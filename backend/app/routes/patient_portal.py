import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import desc

from ..core.deps import get_current_profile, require_roles
from ..db.database import get_db
from ..db.models import Profile, Prescription, VitalsLog, EmergencyAlert, MedicalReport, Admission, Bed

router = APIRouter(prefix="/portal", tags=["patient_portal"])


class PatientVitalsInput(BaseModel):
    bpm: str
    temp: str
    spo2: str
    notes: Optional[str] = None


class EmergencySOSInput(BaseModel):
    message: Optional[str] = "Emergency SOS initiated by patient"


@router.get("/me")
def get_patient_dashboard(
    profile: Profile = Depends(require_roles("patient")),
    db: Session = Depends(get_db)
):
    # Verify or allow patient/admin
    admission = db.query(Admission).filter(
        Admission.patient_id == profile.id,
        Admission.status == "active"
    ).first()

    bed_info = "Virtual Ward / At Home"
    if admission:
        bed = db.query(Bed).filter(Bed.id == admission.bed_id).first()
        if bed:
            bed_info = f"{bed.ward_name} - {bed.bed_number}"

    # Get active prescriptions count
    rx_count = db.query(Prescription).filter(
        Prescription.patient_id == profile.id,
        Prescription.is_active == True
    ).count()

    # Get latest vitals
    latest_vital = db.query(VitalsLog).filter(
        VitalsLog.patient_id == profile.id
    ).order_by(desc(VitalsLog.created_at)).first()

    return {
        "id": str(profile.id),
        "name": profile.full_name,
        "email": profile.email,
        "age": profile.age,
        "department": profile.department or "General",
        "clinicalStatus": profile.clinical_status or "Stable",
        "bed": bed_info,
        "activePrescriptionsCount": rx_count,
        "currentVitals": {
            "bpm": latest_vital.bpm if latest_vital else (profile.bpm or "N/A"),
            "temp": latest_vital.temp if latest_vital else (profile.temp or "N/A"),
            "spo2": latest_vital.spo2 if latest_vital else (profile.spo2 or "N/A"),
            "lastLogged": latest_vital.created_at.isoformat() if latest_vital else None
        }
    }


@router.get("/prescriptions")
def get_my_prescriptions(
    profile: Profile = Depends(require_roles("patient")),
    db: Session = Depends(get_db)
):
    rx_list = db.query(Prescription, Profile.full_name).outerjoin(
        Profile, Prescription.doctor_id == Profile.id
    ).filter(
        Prescription.patient_id == profile.id
    ).order_by(desc(Prescription.prescribed_date)).all()

    return [
        {
            "id": str(rx.id),
            "medicine_name": rx.medicine_name,
            "dosage": rx.dosage,
            "duration": rx.duration,
            "instructions": rx.instructions,
            "is_active": rx.is_active,
            "doctor_name": doc_name or "Attending Physician",
            "prescribed_date": rx.prescribed_date.isoformat() if rx.prescribed_date else None
        }
        for rx, doc_name in rx_list
    ]


@router.get("/vitals")
def get_my_vitals(
    profile: Profile = Depends(require_roles("patient")),
    db: Session = Depends(get_db)
):
    vitals = db.query(VitalsLog).filter(
        VitalsLog.patient_id == profile.id
    ).order_by(desc(VitalsLog.created_at)).limit(30).all()

    return [
        {
            "id": str(v.id),
            "bpm": v.bpm,
            "temp": v.temp,
            "spo2": v.spo2,
            "created_at": v.created_at.isoformat() if v.created_at else None
        }
        for v in vitals
    ]


@router.post("/vitals")
def log_my_vitals(
    payload: PatientVitalsInput,
    profile: Profile = Depends(require_roles("patient")),
    db: Session = Depends(get_db)
):
    new_vital = VitalsLog(
        id=uuid.uuid4(),
        patient_id=profile.id,
        bpm=payload.bpm,
        temp=payload.temp,
        spo2=payload.spo2
    )
    db.add(new_vital)

    # Also update profile's current vitals
    profile.bpm = payload.bpm
    profile.temp = payload.temp
    profile.spo2 = payload.spo2
    profile.updated_at = datetime.now()

    # Automatic alert trigger if vitals are critical
    try:
        bpm_val = float(payload.bpm) if payload.bpm.replace('.', '', 1).isdigit() else None
        spo2_val = float(payload.spo2) if payload.spo2.replace('.', '', 1).isdigit() else None

        if (spo2_val and spo2_val < 92) or (bpm_val and (bpm_val < 50 or bpm_val > 125)):
            alert = EmergencyAlert(
                id=uuid.uuid4(),
                patient_id=profile.id,
                hospital_id=profile.hospital_id,
                message=f"Critical vitals logged: SpO2 {payload.spo2}%, BPM {payload.bpm}",
                status="active"
            )
            db.add(alert)
            profile.clinical_status = "Critical"
    except Exception:
        pass

    db.commit()
    db.refresh(new_vital)

    return {"status": "success", "vital_id": str(new_vital.id), "message": "Vitals recorded successfully"}


@router.post("/emergency-sos")
def trigger_sos(
    payload: EmergencySOSInput,
    profile: Profile = Depends(require_roles("patient")),
    db: Session = Depends(get_db)
):
    alert = EmergencyAlert(
        id=uuid.uuid4(),
        patient_id=profile.id,
        hospital_id=profile.hospital_id,
        message=f"PATIENT EMERGENCY SOS: {payload.message} (From {profile.full_name})",
        status="active"
    )
    profile.clinical_status = "Critical"
    db.add(alert)
    db.commit()

    return {"status": "success", "alert_id": str(alert.id), "message": "Emergency response team notified"}


@router.get("/reports")
def get_my_reports(
    profile: Profile = Depends(require_roles("patient")),
    db: Session = Depends(get_db)
):
    reports = db.query(MedicalReport).filter(
        MedicalReport.patient_id == profile.id
    ).order_by(desc(MedicalReport.created_at)).all()

    return [
        {
            "id": str(r.id),
            "medical_details": r.medical_details,
            "file_url": r.file_url,
            "report_date": r.report_date.isoformat() if r.report_date else None,
            "created_at": r.created_at.isoformat() if r.created_at else None
        }
        for r in reports
    ]
