from pydantic import BaseModel, Field, field_validator, model_validator, EmailStr
from datetime import datetime, date
from typing import Optional
from app.models import SleepType, Mood
import re


class ChildIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    date_of_birth: Optional[date] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name cannot be empty or only whitespace")
        if re.search(r"[<>{}]", v):
            raise ValueError("Name contains invalid characters")
        return v


class ChildOut(ChildIn):
    id: int

    class Config:
        from_attributes = True


class SessionIn(BaseModel):
    child_id: int
    start_at: datetime
    end_at: Optional[datetime] = None

    # DB: kind is NOT NULL, so make it required
    kind: SleepType

    mood: Optional[Mood] = None
    note: Optional[str] = Field(None, max_length=500)

    @field_validator("note")
    @classmethod
    def validate_note(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        v = " ".join(v.split())
        return v if v else None

    @model_validator(mode="after")
    def validate_times(self):
        if self.end_at is not None and self.end_at <= self.start_at:
            raise ValueError("end_at must be after start_at")
        return self


class SessionOut(SessionIn):
    id: int

    class Config:
        from_attributes = True


class SettingsIn(BaseModel):
    night_start: str = Field(pattern=r"^\d{2}:\d{2}$")
    night_end: str = Field(pattern=r"^\d{2}:\d{2}$")
    session_window_hours: int = Field(
        default=168, ge=1, le=168, description="Hours to show in recent sessions (1-168)"
    )


class SettingsOut(SettingsIn):
    id: int

    class Config:
        from_attributes = True

class UserAuthIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8, max_length=128)

