from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, Literal
from datetime import date, time
import uuid

from ..core.deps import require_roles
from ..db.database import get_db
from ..db.models import Profile

router = APIRouter()


# ─── GET: My Shifts ─────────────────────────────────────────
@router.get("/schedule/shifts")
def get_my_shifts(
    db: Session = Depends(get_db),
    doctor: Profile = Depends(require_roles("doctor", "nurse"))
):
    """Fetch all duty shifts assigned to the logged-in staff member."""

    result = db.execute(text("""
        SELECT id::text, shift_date::text, start_time::text, end_time::text,
               shift_type, created_at
        FROM duty_shifts
        WHERE staff_id = :did
        ORDER BY shift_date DESC
        LIMIT 60
    """), {"did": str(doctor.id)})

    rows = result.mappings().all()
    return [dict(r) for r in rows]


# ─── POST: Add a Shift (doctor self-registers) ──────────────
class ShiftCreate(BaseModel):
    shift_date: str                 # "2026-06-01"
    start_time: str                 # "08:00"
    end_time: str                   # "16:00"
    shift_type: Literal["morning", "evening", "night", "on-call"]

@router.post("/schedule/shifts")
def add_shift(
    payload: ShiftCreate,
    db: Session = Depends(get_db),
    doctor: Profile = Depends(require_roles("doctor", "nurse"))
):
    """Allow staff to add their own duty shift."""

    new_id = uuid.uuid4()
    db.execute(text("""
        INSERT INTO duty_shifts (id, staff_id, hospital_id, shift_date, start_time, end_time, shift_type)
        VALUES (:id, :staff_id, :hospital_id, :shift_date, :start_time, :end_time, :shift_type)
    """), {
        "id":          str(new_id),
        "staff_id":    str(doctor.id),
        "hospital_id": str(doctor.hospital_id),
        "shift_date":  payload.shift_date,
        "start_time":  payload.start_time,
        "end_time":    payload.end_time,
        "shift_type":  payload.shift_type,
    })
    db.commit()
    return {"id": str(new_id), "message": "Shift added successfully", "shift_date": payload.shift_date}


# ─── DELETE: Remove a Shift ─────────────────────────────────
@router.delete("/schedule/shifts/{shift_id}")
def delete_shift(
    shift_id: str,
    db: Session = Depends(get_db),
    doctor: Profile = Depends(require_roles("doctor", "nurse"))
):
    """Allow staff to delete their own shift."""

    result = db.execute(text("""
        DELETE FROM duty_shifts
        WHERE id = :sid AND staff_id = :did
    """), {"sid": shift_id, "did": str(doctor.id)})
    db.commit()

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Shift not found or not yours")
    return {"message": "Shift deleted"}


# ─── GET: My Appointments ───────────────────────────────────
@router.get("/schedule/appointments")
def get_my_appointments(
    db: Session = Depends(get_db),
    doctor: Profile = Depends(require_roles("doctor", "nurse"))
):
    """Fetch all appointments for the logged-in doctor."""

    result = db.execute(text("""
        SELECT
            a.id::text, a.appointment_time, a.status,
            a.meeting_link, a.notes,
            p.full_name AS patient_name,
            COALESCE(p.age, 0) AS patient_age
        FROM appointments a
        JOIN profiles p ON p.id = a.patient_id
        WHERE a.doctor_id = :did
        ORDER BY a.appointment_time ASC
        LIMIT 50
    """), {"did": str(doctor.id)})

    rows = result.mappings().all()
    return [dict(r) for r in rows]
