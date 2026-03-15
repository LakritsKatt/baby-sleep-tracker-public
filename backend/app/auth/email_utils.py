import hashlib
import secrets

from fastapi_mail import ConnectionConfig, FastMail, MessageSchema, MessageType

from app.settings import settings


def make_reset_token() -> tuple[str, str]:
    """Return (raw_token, sha256_hex_hash). Only the hash is stored in the DB."""
    raw = secrets.token_urlsafe(32)
    hashed = hashlib.sha256(raw.encode()).hexdigest()
    return raw, hashed


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def _mail_config() -> ConnectionConfig:
    return ConnectionConfig(
        MAIL_USERNAME=settings.mail_username,
        MAIL_PASSWORD=settings.mail_password,
        MAIL_FROM=settings.mail_from,
        MAIL_FROM_NAME=settings.mail_from_name,
        MAIL_PORT=settings.mail_port,
        MAIL_SERVER=settings.mail_server,
        MAIL_STARTTLS=settings.mail_starttls,
        MAIL_SSL_TLS=settings.mail_ssl_tls,
        USE_CREDENTIALS=bool(settings.mail_username),
        VALIDATE_CERTS=True,
    )


async def send_reset_email(to_email: str, raw_token: str) -> None:
    reset_url = f"{settings.frontend_base_url}/reset-password?token={raw_token}"
    body = (
        f"Hi,\n\n"
        f"You requested a password reset for your Baby Sleep Tracker account.\n\n"
        f"Click the link below to set a new password "
        f"(expires in {settings.password_reset_expire_minutes} minutes):\n\n"
        f"{reset_url}\n\n"
        f"If you didn't request this, you can safely ignore this email.\n"
    )
    message = MessageSchema(
        subject="Reset your Baby Sleep Tracker password",
        recipients=[to_email],
        body=body,
        subtype=MessageType.plain,
    )
    fm = FastMail(_mail_config())
    await fm.send_message(message)
