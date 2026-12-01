import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session

from ..core.deps import get_current_profile, require_roles, hash_password
from ..db.database import get_db
from ..db.models import Profile, Bed, Admission, EmergencyAlert, Hospital

router = APIRouter(prefix="/admin", tags=["admin"])


class CreateStaffInput(BaseModel):
    full_name: str
    email: str
    password: str
    role: str # 'doctor', 'nurse', 'admin'
    department: Optional[str] = "General"
    phone: Optional[str] = None


class AddBedInput(BaseModel):
    bed_number: str
    ward_name: str


class ToggleUserStatusInput(BaseModel):
    is_active: bool


@router.get("/stats")
def get_admin_stats(
    profile: Profile = Depends(require_roles("admin")),
    db: Session = Depends(get_db)
):
    total_doctors = db.query(Profile).filter(Profile.role == "doctor").count()
    total_nurses = db.query(Profile).filter(Profile.role == "nurse").count()
    total_patients = db.query(Profile).filter(Profile.role == "patient").count()
    
    total_beds = db.query(Bed).count()
    occupied_beds = db.query(Bed).filter(Bed.is_occupied == True).count()
    active_alerts = db.query(EmergencyAlert).filter(EmergencyAlert.status == "active").count()

    return {
        "total_doctors": total_doctors,
        "total_nurses": total_nurses,
        "total_patients": total_patients,
        "total_beds": total_beds,
        "occupied_beds": occupied_beds,
        "available_beds": max(0, total_beds - occupied_beds),
        "active_alerts": active_alerts
    }


@router.get("/users")
def get_all_users(
    profile: Profile = Depends(require_roles("admin")),
    db: Session = Depends(get_db)
):
    users = db.query(Profile).order_by(Profile.created_at.desc()).all()
    return [
        {
            "id": str(u.id),
            "name": u.full_name,
            "email": u.email,
            "role": u.role or "patient",
            "department": u.department or "General",
            "phone": u.phone,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None
        }
        for u in users
    ]


@router.post("/users")
def create_staff_user(
    payload: CreateStaffInput,
    profile: Profile = Depends(require_roles("admin")),
    db: Session = Depends(get_db)
):
    email = payload.email.strip().lower()
    existing = db.query(Profile).filter(Profile.email.ilike(email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    # Get hospital id
    h_id = profile.hospital_id
    if not h_id:
        h = db.query(Hospital).first()
        h_id = h.id if h else uuid.uuid4()

    new_user = Profile(
        id=uuid.uuid4(),
        hospital_id=h_id,
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role.lower(),
        department=payload.department or "General",
        phone=payload.phone,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "status": "success",
        "id": str(new_user.id),
        "name": new_user.full_name,
        "role": new_user.role,
        "message": f"{payload.role.capitalize()} account created successfully"
    }


@router.patch("/users/{user_id}/status")
def toggle_user_status(
    user_id: str,
    payload: ToggleUserStatusInput,
    profile: Profile = Depends(require_roles("admin")),
    db: Session = Depends(get_db)
):
    target = db.query(Profile).filter(Profile.id == uuid.UUID(user_id)).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    
    target.is_active = payload.is_active
    db.commit()

    return {"status": "success", "is_active": target.is_active}


@router.get("/beds")
def list_beds(
    profile: Profile = Depends(require_roles("admin")),
    db: Session = Depends(get_db)
):
    beds = db.query(Bed).all()
    return [
        {
            "id": str(b.id),
            "bed_number": b.bed_number,
            "ward_name": b.ward_name,
            "is_occupied": b.is_occupied
        }
        for b in beds
    ]


@router.post("/beds")
def add_new_bed(
    payload: AddBedInput,
    profile: Profile = Depends(require_roles("admin")),
    db: Session = Depends(get_db)
):
    h_id = profile.hospital_id
    if not h_id:
        h = db.query(Hospital).first()
        h_id = h.id if h else uuid.uuid4()

    bed = Bed(
        id=uuid.uuid4(),
        hospital_id=h_id,
        bed_number=payload.bed_number,
        ward_name=payload.ward_name,
        is_occupied=False
    )
    db.add(bed)
    db.commit()
    db.refresh(bed)

    return {"status": "success", "id": str(bed.id), "message": "Bed added successfully"}
