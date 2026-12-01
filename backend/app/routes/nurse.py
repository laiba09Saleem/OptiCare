import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import desc

from ..core.deps import get_current_profile, require_roles
from ..db.database import get_db
from ..db.models import Profile, Bed, Admission, Prescription, MedicationLog, VitalsLog

router = APIRouter(prefix="/nurse", tags=["nurse"])


class MedicationAdministerInput(BaseModel):
    status: str = "given" # 'given', 'skipped', 'refused'
    notes: Optional[str] = None


class NurseVitalInput(BaseModel):
    bpm: str
    temp: str
    spo2: str
    notes: Optional[str] = None


@router.get("/wards")
def get_ward_bed_status(
    profile: Profile = Depends(require_roles("nurse", "doctor")),
    db: Session = Depends(get_db)
):
    beds = db.query(Bed).all()
    results = []

    for b in beds:
        # Find active admission
        active_admission = db.query(Admission, Profile).join(
            Profile, Admission.patient_id == Profile.id
        ).filter(
            Admission.bed_id == b.id,
            Admission.status == "active"
        ).first()

        pt_data = None
        if active_admission:
            adm, pt = active_admission
            pt_data = {
                "patient_id": str(pt.id),
                "name": pt.full_name,
                "clinical_status": pt.clinical_status or "Stable",
                "admission_date": adm.admission_date.isoformat() if adm.admission_date else None
            }

        results.append({
            "bed_id": str(b.id),
            "bed_number": b.bed_number,
            "ward_name": b.ward_name,
            "is_occupied": b.is_occupied,
            "patient": pt_data
        })

    return {"beds": results}


@router.get("/medications")
def get_nurse_medication_schedule(
    profile: Profile = Depends(require_roles("nurse", "doctor")),
    db: Session = Depends(get_db)
):
    # Fetch all active prescriptions for admitted patients
    active_prescriptions = db.query(Prescription, Profile.full_name, Bed.bed_number, Bed.ward_name).join(
        Profile, Prescription.patient_id == Profile.id
    ).outerjoin(
        Admission, (Admission.patient_id == Profile.id) & (Admission.status == "active")
    ).outerjoin(
        Bed, Admission.bed_id == Bed.id
    ).filter(
        Prescription.is_active == True
    ).all()

    items = []
    for rx, pt_name, bed_no, ward_name in active_prescriptions:
        # Get latest log for this prescription
        latest_log = db.query(MedicationLog, Profile.full_name).outerjoin(
            Profile, MedicationLog.administered_by == Profile.id
        ).filter(
            MedicationLog.prescription_id == rx.id
        ).order_by(desc(MedicationLog.administered_at)).first()

        items.append({
            "prescription_id": str(rx.id),
            "patient_id": str(rx.patient_id),
            "patient_name": pt_name,
            "ward": ward_name or "Virtual Ward",
            "bed": bed_no or "Unassigned",
            "medicine_name": rx.medicine_name,
            "dosage": rx.dosage,
            "duration": rx.duration,
            "instructions": rx.instructions,
            "last_administered": {
                "time": latest_log[0].administered_at.isoformat() if latest_log else None,
                "status": latest_log[0].status if latest_log else "Not Administered Yet",
                "nurse": latest_log[1] if latest_log else None
            }
        })

    return {"medications": items}


@router.post("/medications/{prescription_id}/administer")
def administer_medication(
    prescription_id: str,
    payload: MedicationAdministerInput,
    profile: Profile = Depends(require_roles("nurse", "doctor")),
    db: Session = Depends(get_db)
):
    rx = db.query(Prescription).filter(Prescription.id == uuid.UUID(prescription_id)).first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")

    new_log = MedicationLog(
        id=uuid.uuid4(),
        prescription_id=rx.id,
        administered_by=profile.id,
        hospital_id=profile.hospital_id,
        status=payload.status,
        notes=payload.notes,
        administered_at=datetime.now()
    )
    db.add(new_log)
    db.commit()

    return {"status": "success", "message": f"Medication marked as {payload.status}"}


@router.post("/patients/{patient_id}/vitals")
def record_patient_vitals_by_nurse(
    patient_id: str,
    payload: NurseVitalInput,
    profile: Profile = Depends(require_roles("nurse", "doctor")),
    db: Session = Depends(get_db)
):
    pt = db.query(Profile).filter(Profile.id == uuid.UUID(patient_id)).first()
    if not pt:
        raise HTTPException(status_code=404, detail="Patient not found")

    log = VitalsLog(
        id=uuid.uuid4(),
        patient_id=pt.id,
        bpm=payload.bpm,
        temp=payload.temp,
        spo2=payload.spo2
    )
    pt.bpm = payload.bpm
    pt.temp = payload.temp
    pt.spo2 = payload.spo2
    pt.updated_at = datetime.now()

    db.add(log)
    db.commit()

    return {"status": "success", "message": "Vitals charted by nurse"}
