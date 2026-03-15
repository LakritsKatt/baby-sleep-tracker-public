# backend/app/routers/core.py
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, status, Query, Path
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import Optional
from datetime import datetime, time, timezone, timedelta
from zoneinfo import ZoneInfo
from pydantic import BaseModel, Field

from ..settings import settings
from ..db import get_db
from ..auth.deps import get_current_user
from ..models import SleepSession, Child, SleepType, Mood, SettingsKV, User
from ..schemas import ChildIn, ChildOut, SessionIn, SessionOut, SettingsIn, SettingsOut

router = APIRouter(dependencies=[Depends(get_current_user)])


# ---------- helpers ----------
async def _ensure_child(db: AsyncSession, child_id: int, user_id) -> Child:
    res = await db.execute(
        select(Child).where(
            Child.id == child_id,
            Child.user_id == user_id,
        )
    )
    child = res.scalar_one_or_none()
    if child is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Child not found")
    return child


async def _ensure_session(db: AsyncSession, session_id: int, user_id) -> SleepSession:
    res = await db.execute(
        select(SleepSession)
        .join(Child, SleepSession.child_id == Child.id)
        .where(
            SleepSession.id == session_id,
            Child.user_id == user_id,
        )
    )
    s = res.scalar_one_or_none()
    if s is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return s


async def _get_or_create_settings(db: AsyncSession, user_id) -> SettingsKV:
    # per-user settings row (one row per user)
    res = await db.execute(select(SettingsKV).where(SettingsKV.user_id == user_id))
    s = res.scalar_one_or_none()
    if s:
        return s
    s = SettingsKV(user_id=user_id)  # defaults
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return s


def _require_tz(dt: datetime, field: str) -> None:
    if dt.tzinfo is None or dt.tzinfo.utcoffset(dt) is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field} must be timezone-aware (include 'Z' or an offset)",
        )


async def _get_night_window(db: AsyncSession, user_id) -> tuple[str, str]:
    s = await _get_or_create_settings(db, user_id)
    return s.night_start, s.night_end


def _parse_hhmm(value: str) -> time:
    parts = value.split(":")
    h = int(parts[0])
    m = int(parts[1])
    sec = int(parts[2]) if len(parts) > 2 else 0
    return time(h, m, sec)


def _mins_since_midnight(t: time) -> int:
    return t.hour * 60 + t.minute


async def _derive_kind(dt: datetime, db: AsyncSession, user_id) -> SleepType:
    """Return SleepType.night if local wall-clock time is within night window, else nap."""
    if dt.tzinfo is None or dt.tzinfo.utcoffset(dt) is None:
        raise ValueError("dt must be timezone-aware (UTC or offset)")

    tz = ZoneInfo(settings.timezone)
    local_dt = dt.astimezone(tz)

    night_start_str, night_end_str = await _get_night_window(db, user_id)
    night_start = _parse_hhmm(night_start_str)
    night_end = _parse_hhmm(night_end_str)

    t_min = _mins_since_midnight(local_dt.time())
    s_min = _mins_since_midnight(night_start)
    e_min = _mins_since_midnight(night_end)

    if s_min == e_min:
        in_night = True
    elif s_min < e_min:
        in_night = s_min <= t_min <= e_min
    else:
        in_night = (t_min >= s_min) or (t_min <= e_min)

    return SleepType.night if in_night else SleepType.nap


# ---------- sessions by session_id ----------

@router.patch("/sleep_sessions/{session_id}/reopen", status_code=204)
async def reopen_sleep_session(
    session_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await _ensure_session(db, session_id, current_user.id)

    if session.end_at is None:
        return  # already open -> 204

    other_open_res = await db.execute(
        select(SleepSession.id)
        .join(Child, SleepSession.child_id == Child.id)
        .where(
            and_(
                Child.user_id == current_user.id,
                SleepSession.child_id == session.child_id,
                SleepSession.end_at.is_(None),
                SleepSession.id != session.id,
            )
        )
    )
    if other_open_res.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=409,
            detail="Another ongoing session exists for this child; cannot reopen this session.",
        )

    session.end_at = None
    await db.commit()
    return  # 204


@router.delete("/sleep_sessions/{session_id}", status_code=204)
async def delete_sleep_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # If not found (or not owned), treat as no-op (matches your old behavior)
    try:
        session = await _ensure_session(db, session_id, current_user.id)
    except HTTPException:
        return
    await db.delete(session)
    await db.commit()
    return


# ---------- child session actions ----------

@router.post("/children/{child_id}/sessions/start", status_code=201)
async def start_sleep_session(
    child_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _ensure_child(db, child_id, current_user.id)

    res = await db.execute(
        select(SleepSession).where(
            SleepSession.child_id == child_id,
            SleepSession.end_at.is_(None),
        )
    )
    existing = res.scalar_one_or_none()
    if existing:
        return {"id": existing.id, "child_id": child_id, "active": True}

    now_utc = datetime.now(timezone.utc)
    kind = await _derive_kind(now_utc, db, current_user.id)

    s = SleepSession(
        child_id=child_id,
        kind=kind.value,  # store TEXT
        start_at=now_utc,
        end_at=None,
    )
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return {"id": s.id, "child_id": child_id, "active": True}


@router.post("/children/{child_id}/sessions/stop")
async def stop_sleep_session(
    child_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _ensure_child(db, child_id, current_user.id)

    res = await db.execute(
        select(SleepSession)
        .where(
            SleepSession.child_id == child_id,
            SleepSession.end_at.is_(None),
        )
        .order_by(SleepSession.start_at.desc())
        .limit(1)
    )
    active = res.scalar_one_or_none()
    if not active:
        return {"child_id": child_id, "active": False}

    active.end_at = datetime.now(timezone.utc)
    await db.commit()
    return {"id": active.id, "child_id": child_id, "active": False}


@router.get("/children/{child_id}/sessions", response_model=list[SessionOut])
async def list_child_sessions(
    child_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    hours: Optional[int] = Query(
        None,
        ge=1,
        le=168,
        description="Hours to look back from now (default: no time limit)",
    ),
    active: Optional[bool] = Query(
        None,
        description="If true, only the active (end_at is NULL) session; if false, only ended; if omitted, all.",
    ),
):
    await _ensure_child(db, child_id, current_user.id)

    q = select(SleepSession).where(SleepSession.child_id == child_id)

    if hours:
        cutoff_time = datetime.now(timezone.utc) - timedelta(hours=hours)
        q = q.where(SleepSession.start_at >= cutoff_time)

    if active is True:
        q = q.where(SleepSession.end_at.is_(None)).order_by(SleepSession.start_at.desc()).limit(1)
    elif active is False:
        q = (
            q.where(SleepSession.end_at.is_not(None))
            .order_by(SleepSession.start_at.desc())
            .limit(limit)
            .offset(offset)
        )
    else:
        q = q.order_by(SleepSession.start_at.desc()).limit(limit).offset(offset)

    res = await db.execute(q)
    return res.scalars().all()


# ---------- children ----------

@router.post("/children", response_model=ChildOut, status_code=status.HTTP_201_CREATED)
async def create_child(
    payload: ChildIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    child = Child(
        name=payload.name,
        date_of_birth=payload.date_of_birth,
        user_id=current_user.id,
    )
    db.add(child)
    await db.commit()
    await db.refresh(child)

    if hasattr(ChildOut, "model_validate"):
        return ChildOut.model_validate(child, from_attributes=True)
    return ChildOut.from_orm(child)  # type: ignore[attr-defined]  # noqa


@router.get("/children", response_model=list[ChildOut])
async def list_children(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Child)
        .where(Child.user_id == current_user.id)
        .order_by(Child.id)
    )
    rows = result.scalars().all()

    out: list[ChildOut] = []
    for c in rows:
        if hasattr(ChildOut, "model_validate"):
            out.append(ChildOut.model_validate(c, from_attributes=True))
        else:
            out.append(ChildOut.from_orm(c))  # type: ignore[attr-defined]  # noqa
    return out


@router.get("/children/{child_id}", response_model=ChildOut)
async def get_child(
    child_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = await _ensure_child(db, child_id, current_user.id)
    if hasattr(ChildOut, "model_validate"):
        return ChildOut.model_validate(c, from_attributes=True)
    return ChildOut.from_orm(c)  # type: ignore[attr-defined]  # noqa


class ChildRename(BaseModel):
    name: str = Field(min_length=1, max_length=80)


@router.put("/children/{child_id}", response_model=ChildOut)
async def rename_child(
    child_id: int,
    payload: ChildRename,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = await _ensure_child(db, child_id, current_user.id)
    c.name = payload.name
    await db.commit()
    await db.refresh(c)
    if hasattr(ChildOut, "model_validate"):
        return ChildOut.model_validate(c, from_attributes=True)
    return ChildOut.from_orm(c)  # type: ignore[attr-defined]  # noqa


@router.delete("/children/{child_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_child(
    child_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = await _ensure_child(db, child_id, current_user.id)
    await db.delete(c)
    await db.commit()
    return None


# ---------- sessions ----------

class SessionPatch(BaseModel):
    mood: Mood | None = None
    note: str | None = None
    kind: SleepType | None = None


@router.patch("/sessions/{session_id}", response_model=SessionOut)
async def patch_session(
    session_id: int,
    body: SessionPatch,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    s = await _ensure_session(db, session_id, current_user.id)

    if body.mood is not None:
        s.mood = body.mood.value  # store TEXT
    if body.note is not None:
        s.note = body.note
    if body.kind is not None:
        s.kind = body.kind.value  # store TEXT

    await db.commit()
    await db.refresh(s)
    return s


@router.get("/sessions", response_model=list[SessionOut])
async def list_sessions(
    child_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(SleepSession)
        .join(Child, SleepSession.child_id == Child.id)
        .where(Child.user_id == current_user.id)
        .order_by(SleepSession.start_at.desc())
    )

    if child_id is not None:
        await _ensure_child(db, child_id, current_user.id)
        stmt = stmt.where(SleepSession.child_id == child_id)

    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("/sessions", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
async def create_session(
    payload: SessionIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _ensure_child(db, payload.child_id, current_user.id)

    _require_tz(payload.start_at, "start_at")
    if payload.end_at is not None:
        _require_tz(payload.end_at, "end_at")

    if payload.end_at and payload.end_at <= payload.start_at:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="end_at must be after start_at",
        )
    if payload.end_at:
        dur = (payload.end_at - payload.start_at).total_seconds()
        if dur > 36 * 3600:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="session duration too long (max 36h)",
            )

    # SessionIn.kind is required in your schema, but keep fallback for robustness.
    kind_final = payload.kind or await _derive_kind(payload.start_at, db, current_user.id)

    try:
        utc = ZoneInfo("UTC")
        start_utc = payload.start_at.astimezone(utc)
        end_utc = payload.end_at.astimezone(utc) if payload.end_at is not None else None

        s = SleepSession(
            child_id=payload.child_id,
            start_at=start_utc,
            end_at=end_utc,
            kind=kind_final.value if hasattr(kind_final, "value") else str(kind_final),
            mood=payload.mood.value if payload.mood is not None else None,
            note=payload.note,
        )
        db.add(s)
        await db.commit()
        await db.refresh(s)
        return s
    except Exception:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create sleep session",
        )


@router.post("/sessions/start", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
async def start_session(
    child_id: int = Query(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _ensure_child(db, child_id, current_user.id)

    existing = await db.execute(
        select(SleepSession).where(
            SleepSession.child_id == child_id,
            SleepSession.end_at.is_(None),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="An ongoing session already exists for this child")

    now_utc = datetime.now(ZoneInfo("UTC"))
    kind = await _derive_kind(now_utc, db, current_user.id)

    s = SleepSession(
        child_id=child_id,
        start_at=now_utc,
        end_at=None,
        kind=kind.value,
        mood=None,
    )
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return s


@router.post("/sessions/{session_id}/stop", response_model=SessionOut)
async def stop_session(
    session_id: int = Path(..., gt=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    s = await _ensure_session(db, session_id, current_user.id)

    if s.end_at is not None:
        raise HTTPException(status_code=409, detail="Session already stopped")

    s.end_at = datetime.now(ZoneInfo("UTC"))
    await db.commit()
    await db.refresh(s)
    return s


@router.get("/sessions/ongoing", response_model=list[SessionOut])
async def list_ongoing(
    child_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(SleepSession)
        .join(Child, SleepSession.child_id == Child.id)
        .where(
            Child.user_id == current_user.id,
            SleepSession.end_at.is_(None),
        )
        .order_by(SleepSession.start_at.desc())
    )

    if child_id is not None:
        await _ensure_child(db, child_id, current_user.id)
        stmt = stmt.where(SleepSession.child_id == child_id)

    res = await db.execute(stmt)
    return res.scalars().all()


# ---------- settings ----------

@router.get("/settings", response_model=SettingsOut)
async def get_settings(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    s = await _get_or_create_settings(db, current_user.id)
    return s


@router.put("/settings", response_model=SettingsOut)
async def update_settings(
    payload: SettingsIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        _ = _parse_hhmm(payload.night_start)
        _ = _parse_hhmm(payload.night_end)
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Times must be HH:MM or HH:MM:SS in 24-hour 0–23 range",
        )

    s = await _get_or_create_settings(db, current_user.id)
    s.night_start = payload.night_start
    s.night_end = payload.night_end
    if payload.session_window_hours:
        s.session_window_hours = payload.session_window_hours
    await db.commit()
    await db.refresh(s)
    return s


# ---------- data export ----------

EXPORT_HEADERS = [
    "child_name",
    "child_date_of_birth",
    "session_type",
    "start_at",
    "end_at",
    "duration_minutes",
    "mood",
    "note",
]


def _session_to_row(session: SleepSession, child: Child) -> dict:
    if session.end_at and session.start_at:
        duration: float | str = round(
            (session.end_at - session.start_at).total_seconds() / 60, 1
        )
    else:
        duration = ""
    kind_val = session.kind.value if hasattr(session.kind, "value") else session.kind
    mood_val = session.mood.value if hasattr(session.mood, "value") else (session.mood or "")
    return {
        "child_name": child.name,
        "child_date_of_birth": child.date_of_birth.isoformat() if child.date_of_birth else "",
        "session_type": kind_val,
        "start_at": session.start_at.isoformat() if session.start_at else "",
        "end_at": session.end_at.isoformat() if session.end_at else "",
        "duration_minutes": duration,
        "mood": mood_val,
        "note": session.note or "",
    }


@router.get("/export")
async def export_sessions(
    format: str = Query("csv", pattern="^(csv|xlsx)$"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export all sleep sessions for all of the current user's children.

    Query param:
      format=csv  (default) — returns UTF-8 CSV
      format=xlsx           — returns Excel workbook
    """
    stmt = (
        select(SleepSession, Child)
        .join(Child, SleepSession.child_id == Child.id)
        .where(Child.user_id == current_user.id)
        .order_by(Child.name, SleepSession.start_at.asc())
    )
    result = await db.execute(stmt)
    rows = result.all()  # list of Row(SleepSession, Child)

    if format == "csv":
        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=EXPORT_HEADERS, lineterminator="\r\n")
        writer.writeheader()
        for session, child in rows:
            writer.writerow(_session_to_row(session, child))
        csv_bytes = buf.getvalue().encode("utf-8")
        return StreamingResponse(
            iter([csv_bytes]),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="sleep-export.csv"'},
        )

    # xlsx
    from openpyxl import Workbook
    from openpyxl.cell import WriteOnlyCell
    from openpyxl.styles import Font

    wb = Workbook(write_only=True)
    ws = wb.create_sheet("Sleep Data")

    # Bold header row
    header_cells = []
    for h in EXPORT_HEADERS:
        cell = WriteOnlyCell(ws, value=h)
        cell.font = Font(bold=True)
        header_cells.append(cell)
    ws.append(header_cells)

    for session, child in rows:
        d = _session_to_row(session, child)
        ws.append([d[h] for h in EXPORT_HEADERS])

    xlsx_buf = io.BytesIO()
    wb.save(xlsx_buf)
    xlsx_buf.seek(0)
    return StreamingResponse(
        iter([xlsx_buf.getvalue()]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="sleep-export.xlsx"'},
    )
