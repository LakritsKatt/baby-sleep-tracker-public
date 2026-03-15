from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional
import json

class Settings(BaseSettings):
    # Database - REQUIRED in production, has dev default
    database_url: str = "postgresql+asyncpg://sleep:sleep@localhost:5432/sleepdb"

    # CORS - should be configured per environment.
    # Accepts: JSON array, comma-separated string, or single URL.
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: object) -> list[str]:
        if isinstance(v, list):
            return v
        if not isinstance(v, str) or not v.strip():
            return ["http://localhost:5173", "http://127.0.0.1:5173"]
        v = v.strip()
        if v.startswith("["):
            return json.loads(v)
        if "," in v:
            return [o.strip() for o in v.split(",") if o.strip()]
        return [v]

    # Timezone and sleep window settings
    timezone: str = "Europe/London"
    night_start: str = "19:00"  # HH:MM, local
    night_end: str = "06:00"    # HH:MM, local

    # --- NEW: JWT auth settings ---
    # In dev you can keep a default; in prod we will enforce it's set properly.
    jwt_secret: str = "dev-only-change-me"
    jwt_exp_minutes: int = 60

    # Email / SMTP settings (for password reset)
    mail_username: str = ""
    mail_password: str = ""
    mail_from: str = "noreply@example.com"
    mail_from_name: str = "Baby Sleep Tracker"
    mail_server: str = "smtp.gmail.com"
    mail_port: int = 587
    mail_starttls: bool = True
    mail_ssl_tls: bool = False

    # Frontend URL used in reset email links
    frontend_base_url: str = "http://localhost:5173"

    # How long password-reset tokens are valid
    password_reset_expire_minutes: int = 60

    # Environment indicator
    environment: str = "development"
    debug: bool = False

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,  # Allow DATABASE_URL or database_url
        extra="ignore",  # Ignore extra env vars
    )

settings = Settings()

# Validate critical settings on import for production
if settings.environment == "production":
    # Ensure we're not using default/weak credentials in production
    if "sleep:sleep" in settings.database_url or "localhost" in settings.database_url:
        raise ValueError(
            "❌ Production environment detected with development database! "
            "Please set DATABASE_URL environment variable with production credentials."
        )

    # Ensure production CORS is set properly
    if "localhost" in str(settings.cors_origins) or "127.0.0.1" in str(settings.cors_origins):
        raise ValueError(
            "❌ Production environment detected with localhost in CORS_ORIGINS! "
            "Please set CORS_ORIGINS to your production domain(s)."
        )

    # --- NEW: enforce real JWT secret in production ---
    if settings.jwt_secret == "dev-only-change-me" or len(settings.jwt_secret) < 32:
        raise ValueError(
            "❌ Production environment detected with weak JWT_SECRET! "
            "Please set JWT_SECRET to a strong random value (32+ chars)."
        )
