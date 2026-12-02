import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..core.deps import (
    create_access_token,
    get_current_profile,
    hash_password,
    verify_password
)
from ..db.database import get_db 
from ..db.models import Profile, Hospital
from ..schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    UserProfileResponse,
    ChangePasswordRequest,
)

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    try:
        email = payload.email.strip().lower()
        profile = db.query(Profile).filter(Profile.email.ilike(email)).first()

        if not profile:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account not found with this email"
            )

        if not profile.password_hash or not verify_password(payload.password, profile.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid password"
            )

        if not profile.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account has been disabled. Contact hospital administrator."
            )

        # Real JWT token with user id, email, and role
        token_data = {
            "sub": str(profile.id),
            "email": profile.email,
            "role": profile.role or "patient",
            "hospital_id": str(profile.hospital_id) if profile.hospital_id else None
        }
        token = create_access_token(token_data)

        return LoginResponse(
            token=token,
            id=str(profile.id),
            name=profile.full_name,
            email=profile.email,
            role=profile.role or "patient",
            department=profile.department or "General",
            hospital_id=str(profile.hospital_id) if profile.hospital_id else None
        )
    except HTTPException as e:
        raise e
    except Exception as e:
        print(f"Login Crash: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")


@router.post("/register", response_model=LoginResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.query(Profile).filter(Profile.email.ilike(email)).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists"
        )

    # Resolve hospital id
    h_id = None
    if payload.hospital_id:
        try:
            h_id = uuid.UUID(payload.hospital_id)
        except Exception:
            pass
    if not h_id:
        first_hosp = db.query(Hospital).first()
        if first_hosp:
            h_id = first_hosp.id
        else:
            new_hosp = Hospital(
                name="OptiCare Central Hospital",
                contact_email="admin@opticare.health",
                contact_phone="+1-800-OPTICARE"
            )
            db.add(new_hosp)
            db.commit()
            db.refresh(new_hosp)
            h_id = new_hosp.id

    new_profile = Profile(
        id=uuid.uuid4(),
        hospital_id=h_id,
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role="patient", # Public signup is strictly patient-only; staff are created by Admin
        department=payload.department or "General",
        phone=payload.phone,
        age=payload.age,
        is_active=True
    )
    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)

    token_data = {
        "sub": str(new_profile.id),
        "email": new_profile.email,
        "role": new_profile.role,
        "hospital_id": str(new_profile.hospital_id)
    }
    token = create_access_token(token_data)

    return LoginResponse(
        token=token,
        id=str(new_profile.id),
        name=new_profile.full_name,
        email=new_profile.email,
        role=new_profile.role,
        department=new_profile.department or "General",
        hospital_id=str(new_profile.hospital_id)
    )


@router.get("/me", response_model=UserProfileResponse)
def get_me(profile: Profile = Depends(get_current_profile)):
    return UserProfileResponse(
        id=str(profile.id),
        name=profile.full_name,
        email=profile.email,
        role=profile.role or "patient",
        department=profile.department or "General",
        phone=profile.phone,
        avatar_url=profile.avatar_url,
        hospital_id=str(profile.hospital_id) if profile.hospital_id else None
    )


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    profile: Profile = Depends(get_current_profile),
    db: Session = Depends(get_db)
):
    if not profile.password_hash or not verify_password(payload.current_password, profile.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    if len(payload.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters"
        )

    profile.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"status": "success", "message": "Password updated successfully"}
