"""Backend integration tests verifying real auth, password hashing, tokens, settings, and multi-user isolation."""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Point tests at an isolated temporary SQLite database before importing app
_TMP = tempfile.TemporaryDirectory()
os.environ["REPOSATHI_DB_PATH"] = str(Path(_TMP.name) / "test_reposathi.db")
os.environ["REPOSATHI_SECRET_KEY"] = "test-secret-key-for-pytest-only-123456"

from app.database import run_migrations  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def _setup_db() -> None:
    run_migrations()


def test_full_auth_and_multi_user_isolation() -> None:
    client = TestClient(app)

    # 1. Health endpoint reports real capability flags
    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    # 2. Protected route rejects unauthenticated access
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/analytics").status_code == 401

    # 3. Signup User A
    r_a = client.post(
        "/api/v1/auth/signup",
        json={"full_name": "Alice Dev", "email": "alice@example.com", "password": "strongpassword123"},
    )
    assert r_a.status_code == 201, r_a.text
    token_a = r_a.json()["access_token"]
    verify_url_a = r_a.json()["dev_verify_url"]
    assert verify_url_a and "token=" in verify_url_a

    # 4. Duplicate email rejected
    r_dup = client.post(
        "/api/v1/auth/signup",
        json={"full_name": "Alice Clone", "email": "alice@example.com", "password": "otherpassword123"},
    )
    assert r_dup.status_code == 409

    # 5. Email verification works once and rejects reuse
    verify_token = verify_url_a.split("token=")[1]
    assert client.post("/api/v1/auth/verify-email", json={"token": verify_token}).status_code == 200
    assert client.post("/api/v1/auth/verify-email", json={"token": verify_token}).status_code == 400

    headers_a = {"Authorization": f"Bearer {token_a}"}
    assert client.get("/api/v1/auth/me", headers=headers_a).json()["user"]["email_verified"] is True

    # 6. User A creates a workflow and updates settings
    wf_a = client.post(
        "/api/v1/workflows",
        headers=headers_a,
        json={"title": "Alice Private Plan", "prompt": "Check auth bug", "status": "draft", "steps": []},
    )
    assert wf_a.status_code == 201
    assert client.patch("/api/v1/settings", headers=headers_a, json={"theme": "dark"}).status_code == 200

    # 7. Signup User B — MUST NOT see User A's workflows, activity, or settings
    r_b = client.post(
        "/api/v1/auth/signup",
        json={"full_name": "Bob Dev", "email": "bob@example.com", "password": "bobpassword456"},
    )
    assert r_b.status_code == 201
    headers_b = {"Authorization": f"Bearer {r_b.json()['access_token']}"}
    assert client.get("/api/v1/workflows", headers=headers_b).json()["workflows"] == []
    assert client.get("/api/v1/settings", headers=headers_b).json()["settings"]["theme"] == "light"

    # 8. Invalid password rejected on login
    assert client.post("/api/v1/auth/login", json={"email": "alice@example.com", "password": "wrong"}).status_code == 401

    # 9. Forgot password + reset revokes old session token
    r_fp = client.post("/api/v1/auth/forgot-password", json={"email": "alice@example.com"})
    assert r_fp.status_code == 200
    reset_token = r_fp.json()["dev_reset_url"].split("token=")[1]
    assert client.post("/api/v1/auth/reset-password", json={"token": reset_token, "new_password": "newpassword789"}).status_code == 200
    assert client.get("/api/v1/auth/me", headers=headers_a).status_code == 401

    # 10. Login succeeds with new password
    r_login = client.post("/api/v1/auth/login", json={"email": "alice@example.com", "password": "newpassword789"})
    assert r_login.status_code == 200
    new_headers_a = {"Authorization": f"Bearer {r_login.json()['access_token']}"}
    analytics_a = client.get("/api/v1/analytics?days=30", headers=new_headers_a).json()
    assert analytics_a["data_status"] == "no_github_data"
    assert analytics_a["workflow_health"]["total"] == 1
    assert analytics_a["ai_usage"] is None
