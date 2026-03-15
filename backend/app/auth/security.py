# backend/app/auth/security.py
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from jose import jwt, JWTError
from passlib.context import CryptContext

from ..settings import settings

# Password hashing (argon2 avoids bcrypt backend drama)
pwd_context = CryptContext(
    schemes=["argon2"],
    deprecated="auto",
)

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    password = password.strip()
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters")
    if len(password) > 256:
        raise ValueError("Password too long (max 256 characters)")
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return pwd_context.verify(password, password_hash)


def create_access_token(sub: str, expires_minutes: Optional[int] = None) -> str:
    """
    sub: typically user_id as a string (UUID)
    """
    # Prefer explicit arg; otherwise use config; fallback to 60 if misconfigured
    raw = expires_minutes if expires_minutes is not None else getattr(settings, "jwt_exp_minutes", 60)

    try:
        expire_minutes = int(raw)
    except (TypeError, ValueError):
        expire_minutes = 60

    # Fail fast if secret is missing/miswired (shouldn't happen now, but saves time)
    secret = getattr(settings, "jwt_secret", None)
    if not secret:
        raise RuntimeError("JWT secret is not configured (missing jwt_secret).")

    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(sub),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=expire_minutes)).timestamp()),
    }
    return jwt.encode(payload, str(secret), algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    """
    Returns decoded claims or raises JWTError; deps.py should translate into 401.
    """
    secret = getattr(settings, "jwt_secret", None)
    if not secret:
        raise RuntimeError("JWT secret is not configured (missing jwt_secret).")

    try:
        return jwt.decode(token, str(secret), algorithms=[ALGORITHM])
    except JWTError as e:
        raise e
