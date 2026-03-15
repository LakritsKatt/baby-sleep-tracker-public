from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import String, Integer, ForeignKey, DateTime, Date, Text, Uuid
from sqlalchemy.sql import func
from datetime import datetime, date
from enum import Enum
from typing import Optional
import uuid


class SleepType(str, Enum):
    night = "night"
    nap = "nap"


class Mood(str, Enum):
    calm = "calm"
    upset = "upset"
    overtired = "overtired"


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,  # matches uuid_generate_v4() behavior fine
    )
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    
    settings: Mapped[Optional["SettingsKV"]] = relationship(
        back_populates="user",
        uselist=False,
        cascade="all, delete",
        passive_deletes=True,

    )   

    children: Mapped[list["Child"]] = relationship(
        back_populates="user",
        cascade="all, delete",
        passive_deletes=True,
    )

    reset_tokens: Mapped[list["PasswordResetToken"]] = relationship(
        cascade="all, delete",
        passive_deletes=True,
    )


class Child(Base):
    __tablename__ = "children"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    date_of_birth: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship(back_populates="children")
    sessions: Mapped[list["SleepSession"]] = relationship(
        back_populates="child",
        cascade="all, delete",
        passive_deletes=True,
    )


class SleepSession(Base):
    __tablename__ = "sleep_sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(
        ForeignKey("children.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    start_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    end_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Option A: Store enum values as TEXT in DB.
    # Validation is handled in Pydantic schemas using SleepType/Mood enums.
    kind: Mapped[str] = mapped_column(Text, nullable=False)
    mood: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    child: Mapped["Child"] = relationship(back_populates="sessions")

class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    token_hash: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class SettingsKV(Base):
    __tablename__ = "settings_kv"

    id: Mapped[int] = mapped_column(primary_key=True)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    night_start: Mapped[str] = mapped_column(String(5), default="19:00", nullable=False)
    night_end: Mapped[str] = mapped_column(String(5), default="06:00", nullable=False)
    session_window_hours: Mapped[int] = mapped_column(Integer, default=48, nullable=False)

    user: Mapped["User"] = relationship(back_populates="settings")
