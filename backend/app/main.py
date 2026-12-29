"""RepoSathi FastAPI Backend — Real Authentication, Multi-User Isolation, GitHub Sync & Analytics."""
from __future__ import annotations

import json
import re
import time
import uuid
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .analytics_service import compute_user_analytics
from .config import (
    COOKIE_SECURE,
    FRONTEND_URL,
    RESET_TOKEN_TTL_SECONDS,
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    VERIFY_TOKEN_TTL_SECONDS,
    github_oauth_configured,
    smtp_configured,
)
from .database import get_conn, run_migrations
from .email_service import send_email
from .github_service import (
    build_oauth_authorize_url,
    exchange_code_for_token,
    fetch_github_user,
    fetch_repo_analytics_snapshot,
    fetch_repo_tree_and_dependencies,
    fetch_user_repositories,
)
from .security import (
    create_signed_token,
    decrypt_secret,
    encrypt_secret,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
    verify_signed_token,
)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
REPO_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")

app = FastAPI(title="RepoSathi API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    run_migrations()


# ---------------------------------------------------------------------------
# Helpers & Auth Dependency
# ---------------------------------------------------------------------------
def _log_activity(
    user_id: str,
    *,
    event_type: str,
    title: str,
    detail: str,
    application: str = "Workspace",
    workspace_id: str | None = None,
    project_name: str | None = None,
    workflow_id: str | None = None,
    status_label: str = "verified",
) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO activity_events
              (id, user_id, workspace_id, project_name, workflow_id, application, event_type, title, detail, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"act_{uuid.uuid4().hex[:10]}",
                user_id,
                workspace_id,
                project_name,
                workflow_id,
                application,
                event_type,
                title,
                detail,
                status_label,
                int(time.time()),
            ),
        )


def _create_session_for_user(user_id: str, response: Response) -> str:
    sid = f"ses_{uuid.uuid4().hex[:16]}"
    token = create_signed_token({"sub": user_id, "sid": sid}, SESSION_TTL_SECONDS)
    now = int(time.time())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
            (sid, user_id, hash_token(token), now + SESSION_TTL_SECONDS, now),
        )
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        samesite="lax",
        secure=COOKIE_SECURE,
        path="/",
    )
    return token


def _extract_token(request: Request) -> str | None:
    auth = request.headers.get("Authorization", "")
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return request.cookies.get(SESSION_COOKIE_NAME)


def get_current_user(request: Request) -> dict[str, Any]:
    token = _extract_token(request)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    payload = verify_signed_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session")
    user_id = payload.get("sub")
    t_hash = hash_token(token)
    now = int(time.time())
    with get_conn() as conn:
        ses = conn.execute(
            "SELECT id, user_id FROM sessions WHERE token_hash = ? AND expires_at > ?",
            (t_hash, now),
        ).fetchone()
        if not ses or ses["user_id"] != user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session revoked or expired")
        row = conn.execute(
            "SELECT id, email, full_name, email_verified, onboarding_completed, github_username, avatar_url, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found")
        ws = conn.execute(
            "SELECT id, name, slug FROM workspaces WHERE owner_user_id = ? ORDER BY created_at ASC LIMIT 1",
            (user_id,),
        ).fetchone()
        gh = conn.execute(
            "SELECT github_username, scopes, connected_at FROM github_connections WHERE user_id = ?",
            (user_id,),
        ).fetchone()
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "email_verified": bool(row["email_verified"]),
        "onboarding_completed": bool(row["onboarding_completed"]),
        "github_username": gh["github_username"] if gh else row["github_username"],
        "github_connected": bool(gh),
        "avatar_url": row["avatar_url"],
        "workspace": dict(ws) if ws else None,
        "created_at": row["created_at"],
    }


def _issue_verification_token(user_id: str, email: str) -> dict[str, object]:
    raw_token = generate_opaque_token(24)
    now = int(time.time())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
            (f"evt_{uuid.uuid4().hex[:10]}", user_id, hash_token(raw_token), now + VERIFY_TOKEN_TTL_SECONDS, now),
        )
    verify_url = f"{FRONTEND_URL}/verify-email?token={raw_token}"
    mail_result = send_email(
        to_email=email,
        subject="Verify your RepoSathi account",
        body=f"Welcome to RepoSathi.\n\nVerify your email address using this link:\n{verify_url}\n\nThis link expires in 24 hours.",
        kind="email_verification",
    )
    return {"mail": mail_result, "verify_url": verify_url if not smtp_configured() else None}


def _get_user_github_token(user_id: str) -> str | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT access_token_encrypted FROM github_connections WHERE user_id = ?",
            (user_id,),
        ).fetchone()
    if not row or not row["access_token_encrypted"]:
        return None
    try:
        return decrypt_secret(row["access_token_encrypted"])
    except Exception:
        return None


# ---------------------------------------------------------------------------
# Request Models
# ---------------------------------------------------------------------------
class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenRequest(BaseModel):
    token: str = Field(min_length=8)


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=8)
    new_password: str = Field(min_length=8, max_length=128)


class GitHubCallbackRequest(BaseModel):
    code: str


class ImportPublicRequest(BaseModel):
    target: str = Field(min_length=1, max_length=200)


class SettingsUpdateRequest(BaseModel):
    theme: str | None = None
    ai_response_detail: str | None = None
    ai_response_style: str | None = None
    explain_code_depth: str | None = None
    context_scope: str | None = None
    preferred_ai_mode: str | None = None


class WorkflowCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    prompt: str = Field(min_length=1)
    project_id: str | None = None
    recipe_id: str | None = None
    ai_mode: str = "manual_chatbot"
    status: str = "draft"
    steps: list[dict[str, Any]] = Field(default_factory=list)


class WorkflowUpdateRequest(BaseModel):
    status: str | None = None
    steps: list[dict[str, Any]] | None = None


# ---------------------------------------------------------------------------
# Health & Auth Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/v1/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "RepoSathi API",
        "github_oauth_configured": github_oauth_configured(),
        "smtp_configured": smtp_configured(),
    }


@app.post("/api/v1/auth/signup", status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest, response: Response) -> dict[str, Any]:
    email = payload.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    user_id = f"usr_{uuid.uuid4().hex[:14]}"
    ws_id = f"ws_{uuid.uuid4().hex[:12]}"
    slug = re.sub(r"[^a-z0-9]+", "-", payload.full_name.lower()).strip("-") or "workspace"
    now = int(time.time())

    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        conn.execute(
            """
            INSERT INTO users (id, email, full_name, password_hash, email_verified, onboarding_completed, created_at, updated_at)
            VALUES (?, ?, ?, ?, 0, 0, ?, ?)
            """,
            (user_id, email, payload.full_name.strip(), hash_password(payload.password), now, now),
        )
        conn.execute(
            "INSERT INTO workspaces (id, owner_user_id, name, slug, created_at) VALUES (?, ?, ?, ?, ?)",
            (ws_id, user_id, f"{payload.full_name.strip().split()[0]}'s Workspace", f"{slug}-{user_id[-4:]}", now),
        )
        conn.execute(
            "INSERT INTO user_settings (user_id, theme, updated_at) VALUES (?, 'light', ?)",
            (user_id, now),
        )

    verify_info = _issue_verification_token(user_id, email)
    token = _create_session_for_user(user_id, response)
    _log_activity(
        user_id,
        workspace_id=ws_id,
        event_type="auth",
        title="Account created",
        detail=f"Registered {email} with isolated workspace.",
    )

    return {
        "access_token": token,
        "user": {
            "id": user_id,
            "email": email,
            "full_name": payload.full_name.strip(),
            "email_verified": False,
            "onboarding_completed": False,
            "github_connected": False,
            "github_username": None,
            "workspace": {"id": ws_id, "name": f"{payload.full_name.strip().split()[0]}'s Workspace"},
        },
        "email_delivery": verify_info["mail"]["delivery"],
        "dev_verify_url": verify_info["verify_url"],
    }


@app.post("/api/v1/auth/login")
def login(payload: LoginRequest, response: Response) -> dict[str, Any]:
    email = payload.email.strip().lower()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, full_name, password_hash, email_verified, onboarding_completed FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    if not row or not row["password_hash"] or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = _create_session_for_user(row["id"], response)
    _log_activity(
        row["id"],
        event_type="auth",
        title="Signed in",
        detail=f"Authenticated session started for {email}.",
    )
    return {
        "access_token": token,
        "user": {
            "id": row["id"],
            "email": row["email"],
            "full_name": row["full_name"],
            "email_verified": bool(row["email_verified"]),
            "onboarding_completed": bool(row["onboarding_completed"]),
        },
    }


@app.post("/api/v1/auth/logout")
def logout(request: Request, response: Response) -> dict[str, str]:
    token = _extract_token(request)
    if token:
        with get_conn() as conn:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(token),))
    response.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return {"status": "signed_out"}


@app.get("/api/v1/auth/me")
def me(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        settings_row = conn.execute(
            "SELECT theme, ai_response_detail, ai_response_style, explain_code_depth, context_scope, preferred_ai_mode FROM user_settings WHERE user_id = ?",
            (user["id"],),
        ).fetchone()
    return {
        "user": user,
        "settings": dict(settings_row) if settings_row else {"theme": "light"},
        "capabilities": {
            "github_oauth_configured": github_oauth_configured(),
            "smtp_configured": smtp_configured(),
        },
    }


@app.post("/api/v1/auth/verify-email")
def verify_email(payload: TokenRequest) -> dict[str, Any]:
    t_hash = hash_token(payload.token)
    now = int(time.time())
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, user_id, expires_at, used_at FROM email_verification_tokens WHERE token_hash = ?",
            (t_hash,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=400, detail="Verification token is invalid.")
        if row["used_at"]:
            raise HTTPException(status_code=400, detail="Verification token has already been used.")
        if row["expires_at"] < now:
            raise HTTPException(status_code=400, detail="Verification token has expired.")
        conn.execute("UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?", (now, row["user_id"]))
        conn.execute("UPDATE email_verification_tokens SET used_at = ? WHERE id = ?", (now, row["id"]))
    _log_activity(row["user_id"], event_type="auth", title="Email verified", detail="Account email verified successfully.")
    return {"verified": True}


@app.post("/api/v1/auth/resend-verification")
def resend_verification(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if user["email_verified"]:
        return {"already_verified": True}
    info = _issue_verification_token(user["id"], user["email"])
    return {
        "sent": True,
        "email_delivery": info["mail"]["delivery"],
        "dev_verify_url": info["verify_url"],
    }


@app.post("/api/v1/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest) -> dict[str, Any]:
    email = payload.email.strip().lower()
    dev_reset_url = None
    with get_conn() as conn:
        row = conn.execute("SELECT id, email FROM users WHERE email = ?", (email,)).fetchone()
    if row:
        raw_token = generate_opaque_token(24)
        now = int(time.time())
        with get_conn() as conn:
            conn.execute(
                "INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
                (f"rst_{uuid.uuid4().hex[:10]}", row["id"], hash_token(raw_token), now + RESET_TOKEN_TTL_SECONDS, now),
            )
        reset_url = f"{FRONTEND_URL}/forgot-password?token={raw_token}"
        send_email(
            to_email=row["email"],
            subject="Reset your RepoSathi password",
            body=f"Reset your password using this link:\n{reset_url}\n\nThis link expires in 1 hour.",
            kind="password_reset",
        )
        if not smtp_configured():
            dev_reset_url = reset_url
    # Non-enumerating safe response
    return {
        "message": "If an account exists for that email, a password reset link has been prepared.",
        "smtp_configured": smtp_configured(),
        "dev_reset_url": dev_reset_url,
    }


@app.post("/api/v1/auth/reset-password")
def reset_password(payload: ResetPasswordRequest) -> dict[str, Any]:
    t_hash = hash_token(payload.token)
    now = int(time.time())
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?",
            (t_hash,),
        ).fetchone()
        if not row or row["used_at"] or row["expires_at"] < now:
            raise HTTPException(status_code=400, detail="Reset token is invalid or expired.")
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (hash_password(payload.new_password), now, row["user_id"]),
        )
        conn.execute("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?", (now, row["id"]))
        # Revoke all existing sessions after password reset
        conn.execute("DELETE FROM sessions WHERE user_id = ?", (row["user_id"],))
    _log_activity(row["user_id"], event_type="auth", title="Password reset", detail="Password updated and previous sessions revoked.")
    return {"reset": True}


@app.get("/api/v1/auth/github/start")
def github_oauth_start() -> dict[str, Any]:
    if not github_oauth_configured():
        raise HTTPException(
            status_code=503,
            detail="GitHub OAuth is not configured on this server. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in backend/.env.",
        )
    state = generate_opaque_token(16)
    return {"authorize_url": build_oauth_authorize_url(state), "state": state}


@app.post("/api/v1/auth/github/callback")
async def github_oauth_callback(
    payload: GitHubCallbackRequest,
    request: Request,
    response: Response,
) -> dict[str, Any]:
    if not github_oauth_configured():
        raise HTTPException(
            status_code=503,
            detail="GitHub OAuth credentials are not configured in backend/.env.",
        )
    token_data = await exchange_code_for_token(payload.code)
    gh_token = token_data["access_token"]
    gh_user = await fetch_github_user(gh_token)
    gh_id = str(gh_user["id"])
    gh_username = gh_user["login"]
    gh_email = (gh_user.get("email") or f"{gh_username}@users.noreply.github.com").lower()
    now = int(time.time())

    # If already signed in, attach GitHub to the active user account
    existing_token = _extract_token(request)
    current_uid = None
    if existing_token:
        tp = verify_signed_token(existing_token)
        if tp:
            current_uid = tp.get("sub")

    with get_conn() as conn:
        if current_uid:
            user_id = current_uid
        else:
            row = conn.execute(
                "SELECT id FROM users WHERE github_user_id = ? OR email = ?",
                (gh_id, gh_email),
            ).fetchone()
            if row:
                user_id = row["id"]
            else:
                user_id = f"usr_{uuid.uuid4().hex[:14]}"
                ws_id = f"ws_{uuid.uuid4().hex[:12]}"
                conn.execute(
                    """
                    INSERT INTO users (id, email, full_name, email_verified, onboarding_completed, github_user_id, github_username, avatar_url, created_at, updated_at)
                    VALUES (?, ?, ?, 1, 0, ?, ?, ?, ?, ?)
                    """,
                    (user_id, gh_email, gh_user.get("name") or gh_username, gh_id, gh_username, gh_user.get("avatar_url"), now, now),
                )
                conn.execute(
                    "INSERT INTO workspaces (id, owner_user_id, name, slug, created_at) VALUES (?, ?, ?, ?, ?)",
                    (ws_id, user_id, f"{gh_username}'s Workspace", f"gh-{gh_username.lower()}", now),
                )
                conn.execute("INSERT INTO user_settings (user_id, theme, updated_at) VALUES (?, 'light', ?)", (user_id, now))

        conn.execute(
            """
            INSERT INTO github_connections (id, user_id, github_user_id, github_username, access_token_encrypted, scopes, connected_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              github_user_id = excluded.github_user_id,
              github_username = excluded.github_username,
              access_token_encrypted = excluded.access_token_encrypted,
              updated_at = excluded.updated_at
            """,
            (f"ghc_{uuid.uuid4().hex[:10]}", user_id, gh_id, gh_username, encrypt_secret(gh_token), token_data.get("scope", "read:user,repo"), now, now),
        )
        conn.execute(
            "UPDATE users SET github_user_id = ?, github_username = ?, avatar_url = ?, updated_at = ? WHERE id = ?",
            (gh_id, gh_username, gh_user.get("avatar_url"), now, user_id),
        )

    session_token = _create_session_for_user(user_id, response)
    _log_activity(user_id, event_type="connection", application="GitHub", title="GitHub OAuth connected", detail=f"Authorized @{gh_username}.")
    return {"access_token": session_token, "github_username": gh_username}


@app.get("/api/v1/auth/dev-outbox")
def dev_outbox(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if smtp_configured():
        return {"messages": [], "note": "SMTP is active; dev outbox is disabled."}
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, to_email, subject, body, kind, created_at FROM email_outbox WHERE to_email = ? ORDER BY created_at DESC LIMIT 10",
            (user["email"],),
        ).fetchall()
    return {"messages": [dict(r) for r in rows]}


@app.post("/api/v1/onboarding/complete")
def complete_onboarding(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute(
            "UPDATE users SET onboarding_completed = 1, updated_at = ? WHERE id = ?",
            (int(time.time()), user["id"]),
        )
    _log_activity(user["id"], event_type="onboarding", title="Onboarding completed", detail="User workspace initialized.")
    return {"onboarding_completed": True}


# ---------------------------------------------------------------------------
# Connections, Projects, Real GitHub Sync & Repository Intelligence
# ---------------------------------------------------------------------------
@app.get("/api/v1/connections")
def list_connections(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        gh = conn.execute(
            "SELECT github_username, scopes, connected_at FROM github_connections WHERE user_id = ?",
            (user["id"],),
        ).fetchone()
    return {
        "connections": [
            {
                "id": "github",
                "name": "GitHub",
                "status": "connected" if gh else "not_connected",
                "account_identity": f"@{gh['github_username']}" if gh else None,
                "scopes": gh["scopes"].split(",") if gh else ["metadata:read", "contents:read"],
                "oauth_configured": github_oauth_configured(),
                "connected_at": gh["connected_at"] if gh else None,
            },
            {
                "id": "issue_tracker",
                "name": "Issue Tracker (Linear)",
                "status": "not_connected",
                "account_identity": None,
                "scopes": ["issues:read", "comments:create (approval gated)"],
                "oauth_configured": False,
                "connected_at": None,
            },
        ]
    }


@app.delete("/api/v1/connections/github")
def disconnect_github(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    with get_conn() as conn:
        conn.execute("DELETE FROM github_connections WHERE user_id = ?", (user["id"],))
    _log_activity(user["id"], event_type="connection", application="GitHub", title="GitHub disconnected", detail="Revoked stored GitHub token.", status_label="pending")
    return {"status": "disconnected"}


@app.get("/api/v1/projects")
def list_projects(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM projects WHERE user_id = ? ORDER BY COALESCE(last_synced_at, created_at) DESC",
            (user["id"],),
        ).fetchall()
    return {"projects": [dict(r) for r in rows]}


@app.post("/api/v1/projects/import-public")
async def import_public_github(
    payload: ImportPublicRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Import real public GitHub repositories (owner/repo or username) isolated to current user."""
    raw = payload.target.strip().replace("https://github.com/", "").strip("/")
    token = _get_user_github_token(user["id"])
    ws_id = user["workspace"]["id"] if user.get("workspace") else f"ws_{user['id']}"
    now = int(time.time())

    try:
        if REPO_RE.match(raw):
            snap = await fetch_repo_analytics_snapshot(raw, 30, token)
            owner, name = raw.split("/", 1)
            proj_id = f"prj_{uuid.uuid4().hex[:10]}"
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO projects (id, user_id, workspace_id, name, full_name, owner, default_branch, language, visibility, description, html_url, stars_count, open_issues_count, is_selected, source, last_synced_at, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'public', ?, ?, ?, ?, 1, 'github_public', ?, ?)
                    ON CONFLICT(user_id, full_name) DO UPDATE SET
                      default_branch = excluded.default_branch,
                      stars_count = excluded.stars_count,
                      open_issues_count = excluded.open_issues_count,
                      last_synced_at = excluded.last_synced_at
                    """,
                    (
                        proj_id,
                        user["id"],
                        ws_id,
                        name,
                        raw,
                        owner,
                        snap["default_branch"],
                        next(iter((snap["languages"] or {}).keys()), None),
                        f"Imported from GitHub ({raw})",
                        f"https://github.com/{raw}",
                        snap["stars_count"],
                        snap["open_issues_count"],
                        now,
                        now,
                    ),
                )
                saved = conn.execute(
                    "SELECT id FROM projects WHERE user_id = ? AND full_name = ?",
                    (user["id"], raw),
                ).fetchone()
                real_pid = saved["id"]
                conn.execute(
                    """
                    INSERT INTO repo_snapshots (id, user_id, project_id, window_days, payload_json, fetched_at)
                    VALUES (?, ?, ?, 30, ?, ?)
                    ON CONFLICT(user_id, project_id, window_days) DO UPDATE SET
                      payload_json = excluded.payload_json,
                      fetched_at = excluded.fetched_at
                    """,
                    (f"snp_{uuid.uuid4().hex[:10]}", user["id"], real_pid, json.dumps(snap), now),
                )
            _log_activity(user["id"], event_type="sync", application="GitHub", project_name=raw, title=f"Imported {raw}", detail="Fetched real 30-day commit, PR, issue, and language metrics from GitHub REST API.")
            return {"imported": 1, "project_id": real_pid}

        repos = await fetch_user_repositories(token, username=raw)
        imported = 0
        with get_conn() as conn:
            for r in repos[:12]:
                full_name = r["full_name"]
                owner = r["owner"]["login"]
                conn.execute(
                    """
                    INSERT INTO projects (id, user_id, workspace_id, name, full_name, owner, default_branch, language, visibility, description, html_url, stars_count, open_issues_count, is_selected, source, last_synced_at, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'github_public', NULL, ?)
                    ON CONFLICT(user_id, full_name) DO UPDATE SET
                      description = excluded.description,
                      stars_count = excluded.stars_count,
                      open_issues_count = excluded.open_issues_count
                    """,
                    (
                        f"prj_{uuid.uuid4().hex[:10]}",
                        user["id"],
                        ws_id,
                        r["name"],
                        full_name,
                        owner,
                        r.get("default_branch", "main"),
                        r.get("language"),
                        "private" if r.get("private") else "public",
                        r.get("description") or "",
                        r.get("html_url"),
                        r.get("stargazers_count", 0),
                        r.get("open_issues_count", 0),
                        now,
                    ),
                )
                imported += 1
        _log_activity(user["id"], event_type="sync", application="GitHub", title=f"Imported {imported} repositories", detail=f"Loaded public repositories for @{raw}.")
        return {"imported": imported}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"GitHub API request failed: {exc}") from exc


@app.post("/api/v1/projects/{project_id}/sync")
async def sync_project(
    project_id: str,
    days: int = Query(default=30, ge=7, le=90),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with get_conn() as conn:
        proj = conn.execute(
            "SELECT * FROM projects WHERE id = ? AND user_id = ?",
            (project_id, user["id"]),
        ).fetchone()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    token = _get_user_github_token(user["id"])
    snap = await fetch_repo_analytics_snapshot(proj["full_name"], days, token)
    now = int(time.time())
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO repo_snapshots (id, user_id, project_id, window_days, payload_json, fetched_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, project_id, window_days) DO UPDATE SET
              payload_json = excluded.payload_json,
              fetched_at = excluded.fetched_at
            """,
            (f"snp_{uuid.uuid4().hex[:10]}", user["id"], project_id, days, json.dumps(snap), now),
        )
        conn.execute("UPDATE projects SET last_synced_at = ? WHERE id = ?", (now, project_id))
    _log_activity(user["id"], event_type="sync", application="GitHub", project_name=proj["full_name"], title=f"Synced {days}-day analytics", detail=f"Updated {proj['full_name']} from GitHub REST API.")
    return {"synced": True, "snapshot": snap}


@app.get("/api/v1/projects/{project_id}/intelligence")
async def project_intelligence(
    project_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with get_conn() as conn:
        proj = conn.execute(
            "SELECT * FROM projects WHERE id = ? AND user_id = ?",
            (project_id, user["id"]),
        ).fetchone()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    token = _get_user_github_token(user["id"])
    return await fetch_repo_tree_and_dependencies(proj["full_name"], proj["default_branch"], token)


@app.get("/api/v1/analytics")
def get_analytics(
    days: int = Query(default=30, ge=7, le=90),
    project_id: str | None = Query(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    return compute_user_analytics(user["id"], days, project_id or None)


# ---------------------------------------------------------------------------
# User-Scoped Workflows, Activity & Settings
# ---------------------------------------------------------------------------
@app.get("/api/v1/workflows")
def list_workflows(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM workflows WHERE user_id = ? ORDER BY updated_at DESC",
            (user["id"],),
        ).fetchall()
    out = []
    for r in rows:
        item = dict(r)
        item["steps"] = json.loads(item.pop("steps_json"))
        out.append(item)
    return {"workflows": out}


@app.post("/api/v1/workflows", status_code=status.HTTP_201_CREATED)
def create_workflow(
    payload: WorkflowCreateRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    wf_id = f"wf_{uuid.uuid4().hex[:10]}"
    ws_id = user["workspace"]["id"] if user.get("workspace") else f"ws_{user['id']}"
    now = int(time.time())
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO workflows (id, user_id, workspace_id, project_id, title, prompt, status, recipe_id, ai_mode, steps_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                wf_id,
                user["id"],
                ws_id,
                payload.project_id,
                payload.title,
                payload.prompt,
                payload.status,
                payload.recipe_id,
                payload.ai_mode,
                json.dumps(payload.steps),
                now,
                now,
            ),
        )
    _log_activity(user["id"], workflow_id=wf_id, event_type="workflow", title=f"Created workflow: {payload.title}", detail="Saved workflow plan to user account.")
    return {"id": wf_id, "status": payload.status, "created_at": now}


@app.patch("/api/v1/workflows/{workflow_id}")
def update_workflow(
    workflow_id: str,
    payload: WorkflowUpdateRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM workflows WHERE id = ? AND user_id = ?",
            (workflow_id, user["id"]),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Workflow not found")
        next_status = payload.status or row["status"]
        next_steps = json.dumps(payload.steps) if payload.steps is not None else row["steps_json"]
        conn.execute(
            "UPDATE workflows SET status = ?, steps_json = ?, updated_at = ? WHERE id = ? AND user_id = ?",
            (next_status, next_steps, int(time.time()), workflow_id, user["id"]),
        )
    return {"id": workflow_id, "status": next_status}


@app.get("/api/v1/activity")
def list_activity(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM activity_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 100",
            (user["id"],),
        ).fetchall()
    return {"events": [dict(r) for r in rows]}


@app.get("/api/v1/settings")
def get_settings(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM user_settings WHERE user_id = ?", (user["id"],)).fetchone()
    return {"settings": dict(row) if row else {"theme": "light"}}


@app.patch("/api/v1/settings")
def update_settings(
    payload: SettingsUpdateRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    allowed = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not allowed:
        return get_settings(user)
    now = int(time.time())
    with get_conn() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO user_settings (user_id, theme, updated_at) VALUES (?, 'light', ?)",
            (user["id"], now),
        )
        sets = ", ".join(f"{k} = ?" for k in allowed.keys())
        conn.execute(
            f"UPDATE user_settings SET {sets}, updated_at = ? WHERE user_id = ?",
            [*allowed.values(), now, user["id"]],
        )
        row = conn.execute("SELECT * FROM user_settings WHERE user_id = ?", (user["id"],)).fetchone()
    return {"settings": dict(row)}
