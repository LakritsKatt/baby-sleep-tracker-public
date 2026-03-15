"""Tests for Pydantic schema validation (pure unit tests, no HTTP needed)."""
import pytest
from pydantic import ValidationError
from datetime import datetime, timezone, timedelta

from app.schemas import ChildIn, SessionIn, SettingsIn, UserAuthIn
from app.models import SleepType


def test_child_name_rejects_angle_brackets():
    with pytest.raises(ValidationError):
        ChildIn(name="<script>alert(1)</script>")


def test_child_name_rejects_curly_braces():
    with pytest.raises(ValidationError):
        ChildIn(name="Baby {bad}")


def test_child_name_accepts_normal_name():
    child = ChildIn(name="  Alice  ")
    assert child.name == "Alice"  # strips whitespace


def test_session_end_before_start_raises():
    start = datetime(2024, 1, 1, 10, 0, tzinfo=timezone.utc)
    end = datetime(2024, 1, 1, 9, 0, tzinfo=timezone.utc)
    with pytest.raises(ValidationError):
        SessionIn(child_id=1, start_at=start, end_at=end, kind=SleepType.nap)


def test_session_valid_times():
    start = datetime(2024, 1, 1, 10, 0, tzinfo=timezone.utc)
    end = datetime(2024, 1, 1, 11, 0, tzinfo=timezone.utc)
    s = SessionIn(child_id=1, start_at=start, end_at=end, kind=SleepType.nap)
    assert s.end_at > s.start_at


def test_settings_invalid_time_format():
    with pytest.raises(ValidationError):
        SettingsIn(night_start="7pm", night_end="06:00")


def test_settings_valid():
    s = SettingsIn(night_start="19:00", night_end="06:00")
    assert s.night_start == "19:00"


def test_password_min_length():
    with pytest.raises(ValidationError):
        UserAuthIn(email="a@b.com", password="short")


def test_password_valid():
    u = UserAuthIn(email="a@b.com", password="password123")
    assert u.password == "password123"
