"""Centralized configuration for the RepoSathi FastAPI backend."""
from __future__ import annotations

import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv_file(path: Path) -> None:
    if not path.exists():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


_load_dotenv_file(BASE_DIR / ".env")

SECRET_KEY = os.environ.get("REPOSATHI_SECRET_KEY") or secrets.token_urlsafe(48)
DB_PATH = os.environ.get("REPOSATHI_DB_PATH") or str(BASE_DIR / "reposathi.db")
FRONTEND_URL = (os.environ.get("FRONTEND_URL") or "http://localhost:5173").rstrip("/")

GITHUB_CLIENT_ID = os.environ.get("GITHUB_CLIENT_ID", "").strip()
GITHUB_CLIENT_SECRET = os.environ.get("GITHUB_CLIENT_SECRET", "").strip()
GITHUB_REDIRECT_URI = (
    os.environ.get("GITHUB_REDIRECT_URI") or f"{FRONTEND_URL}/auth/callback"
).strip()

SMTP_HOST = os.environ.get("SMTP_HOST", "").strip()
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "").strip()
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "").strip()
SMTP_FROM = os.environ.get("SMTP_FROM", "no-reply@reposathi.local").strip()

COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
SESSION_COOKIE_NAME = "reposathi_session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days
VERIFY_TOKEN_TTL_SECONDS = 60 * 60 * 24  # 24 hours
RESET_TOKEN_TTL_SECONDS = 60 * 60  # 1 hour


def github_oauth_configured() -> bool:
    return bool(GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET)


def smtp_configured() -> bool:
    return bool(SMTP_HOST and SMTP_USER and SMTP_PASSWORD)
