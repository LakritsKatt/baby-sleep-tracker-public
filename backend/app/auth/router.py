from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from .email_utils import make_reset_token, hash_token, send_reset_email
from .security import hash_password, verify_password, create_access_token
from ..db import get_db
from ..limiter import limiter
from ..models import PasswordResetToken, User
from ..schemas import ForgotPasswordIn, ResetPasswordIn, UserAuthIn, TokenOut
from ..settings import settings

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenOut)
@limiter.limit("5/minute")
async def register(request: Request, payload: UserAuthIn, db: AsyncSession = Depends(get_db)):
    email = payload.email.strip().lower()

    existing = (
        await db.execute(select(User).where(User.email == email))
    ).scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration failed",
        )

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(str(user.id))
    return TokenOut(access_token=token, token_type="bearer")


@router.post("/login", response_model=TokenOut)
@limiter.limit("5/minute")
async def login(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    """
    OAuth2-compatible login.
    Swagger sends:
      - username (we treat as email)
      - password
    """
    email = form.username.strip().lower()

    user = (
        await db.execute(select(User).where(User.email == email))
    ).scalar_one_or_none()

    if not user or not verify_password(form.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    token = create_access_token(str(user.id))
    return TokenOut(access_token=token, token_type="bearer")


@router.post("/forgot-password", status_code=200)
@limiter.limit("3/hour")
async def forgot_password(
    request: Request,
    payload: ForgotPasswordIn,
    db: AsyncSession = Depends(get_db),
):
    """Request a password-reset email. Always returns 200 to avoid email enumeration."""
    email = payload.email.strip().lower()
    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if user:
        raw_token, token_hash = make_reset_token()
        expires = datetime.now(timezone.utc) + timedelta(
            minutes=settings.password_reset_expire_minutes
        )
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=token_hash,
                expires_at=expires,
            )
        )
        await db.commit()
        await send_reset_email(user.email, raw_token)
    return {"message": "If that email is registered, a reset link has been sent."}


@router.post("/reset-password", status_code=200)
@limiter.limit("10/hour")
async def reset_password(
    request: Request,
    payload: ResetPasswordIn,
    db: AsyncSession = Depends(get_db),
):
    """Consume a reset token and update the user's password."""
    token_hash = hash_token(payload.token)
    record = (
        await db.execute(
            select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
        )
    ).scalar_one_or_none()

    if (
        not record
        or record.used_at is not None
        or record.expires_at < datetime.now(timezone.utc)
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    user = (await db.execute(select(User).where(User.id == record.user_id))).scalar_one()
    user.password_hash = hash_password(payload.new_password)
    record.used_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Password updated successfully"}
