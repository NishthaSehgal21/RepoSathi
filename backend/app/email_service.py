"""Email delivery service: sends real SMTP email when configured, otherwise records in dev outbox."""
from __future__ import annotations

import smtplib
import time
import uuid
from email.message import EmailMessage

from .config import SMTP_FROM, SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER, smtp_configured
from .database import get_conn


def send_email(*, to_email: str, subject: str, body: str, kind: str) -> dict[str, object]:
    """Send an email via SMTP when configured; otherwise persist in email_outbox honestly."""
    outbox_id = f"mail_{uuid.uuid4().hex[:12]}"
    delivered_via = "dev_outbox"

    if smtp_configured():
        msg = EmailMessage()
        msg["From"] = SMTP_FROM
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.set_content(body)
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)
        delivered_via = "smtp"

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO email_outbox (id, to_email, subject, body, kind, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (outbox_id, to_email, subject, body, kind, int(time.time())),
        )

    return {"id": outbox_id, "delivery": delivered_via}
