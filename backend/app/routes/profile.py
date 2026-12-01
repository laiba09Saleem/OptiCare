from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from ..core.deps import get_current_profile
from ..db.database import get_db
from ..db.models import Profile

router = APIRouter()

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    age: Optional[int] = None
    department: Optional[str] = None
    avatar_url: Optional[str] = None

@router.get("/profile")
def get_my_profile(
    profile: Profile = Depends(get_current_profile)
):
    """Get the currently logged-in user's profile"""
    return {
        "id": str(profile.id),
        "full_name": profile.full_name,
        "email": profile.email,
        "role": profile.role,
        "phone": profile.phone,
        "age": profile.age,
        "department": profile.department,
        "avatar_url": profile.avatar_url,
        "hospital_id": str(profile.hospital_id) if profile.hospital_id else None,
        "is_active": profile.is_active,
        "created_at": profile.created_at.isoformat() if profile.created_at else None,
    }

@router.patch("/profile")
def update_my_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current: Profile = Depends(get_current_profile)
):
    """Update the currently logged-in user's profile"""
    profile = db.query(Profile).filter(Profile.id == current.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    for key, value in payload.dict(exclude_unset=True).items():
        setattr(profile, key, value)

    db.commit()
    db.refresh(profile)
    return {"message": "Profile updated successfully", "full_name": profile.full_name}
