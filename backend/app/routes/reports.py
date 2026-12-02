import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List

from ..core.deps import require_roles
from ..db.database import get_db
from ..db import storage
from ..db.models import (
    Profile,
    Hospital,
    Bed,
    Admission,
    Prescription,
    MedicationLog,
    EmergencyAlert,
    MedicalReport as MedicalReportModel,
)
from ..schemas.reports import MedicalReport, PatientTimeline

router = APIRouter()
REPORTS_BUCKET = os.getenv("SUPABASE_REPORTS_BUCKET", "reports")

@router.get("/reports")
def list_reports(
    db: Session = Depends(get_db),
    current_user: Profile = Depends(require_roles("doctor", "nurse"))
):
    from datetime import datetime
    total_patients = db.query(Profile).filter(Profile.role == "patient").count()
    critical_patients = db.query(Profile).filter(
        Profile.role == "patient",
        Profile.clinical_status.ilike("critical")
    ).count()
    total_beds = db.query(Bed).count()
    occupied_beds = db.query(Bed).filter(Bed.is_occupied == True).count()
    active_rx = db.query(Prescription).filter(Prescription.is_active == True).count()
    active_alerts = db.query(EmergencyAlert).filter(EmergencyAlert.status == "active").count()

    total_med_logs = db.query(MedicationLog).count()
    given_med_logs = db.query(MedicationLog).filter(MedicationLog.status == "given").count()
    compliance_pct = round((given_med_logs / total_med_logs) * 100, 1) if total_med_logs > 0 else 100.0
    occupancy_pct = round((occupied_beds / total_beds) * 100, 1) if total_beds > 0 else 0.0

    today_str = datetime.now().strftime("%Y-%m-%d")

    live_reports = [
        {
            "id": "LIVE-CENSUS",
            "title": f"Hospital Census & Bed Occupancy ({occupied_beds}/{total_beds} Beds Occupied)",
            "author": current_user.full_name,
            "type": "Administrative",
            "date": today_str,
            "summary": f"Total Patients: {total_patients} | Bed Occupancy: {occupancy_pct}% ({occupied_beds}/{total_beds}) | Active Prescriptions: {active_rx}",
        },
        {
            "id": "LIVE-TRIAGE",
            "title": f"Critical Triage & Emergency Alerts ({critical_patients} Critical, {active_alerts} Active SOS)",
            "author": "Clinical Triage System",
            "type": "Emergency",
            "date": today_str,
            "summary": f"Critical Patients Monitored: {critical_patients} | Unresolved Emergency Alerts: {active_alerts}",
        },
        {
            "id": "LIVE-EMAR",
            "title": f"Medication Administration Compliance ({compliance_pct}%)",
            "author": "Pharmacy & Nursing E-MAR",
            "type": "Clinical",
            "date": today_str,
            "summary": f"Total Doses Logged: {total_med_logs} | Administered On-Time: {given_med_logs} | Active Rx: {active_rx}",
        },
    ]

    # Append actual uploaded medical reports from DB
    db_reports = (
        db.query(MedicalReportModel, Profile.full_name)
        .outerjoin(Profile, MedicalReportModel.patient_id == Profile.id)
        .order_by(MedicalReportModel.created_at.desc())
        .limit(20)
        .all()
    )
    for rep, pt_name in db_reports:
        live_reports.append({
            "id": str(rep.id)[:8].upper(),
            "title": f"{rep.medical_details or 'Diagnostic Report'} — {pt_name or 'Patient'}",
            "author": "Attending Physician",
            "type": "Clinical",
            "date": rep.created_at.strftime("%Y-%m-%d") if rep.created_at else today_str,
            "file_url": rep.file_url,
            "summary": f"Patient: {pt_name or 'N/A'} | Record ID: {rep.id}",
        })

    return live_reports

@router.post("/medical-reports", response_model=MedicalReport)
async def upload_medical_report(
    patient_id: UUID = Form(...),
    report_name: str = Form(...),
    report_type: str = Form(...),
    summary: str = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    doctor: Profile = Depends(require_roles("doctor", "nurse"))
):
    from ..core.storage_utils import upload_to_supabase
    import uuid
    
    file_ext = file.filename.split('.')[-1] if '.' in file.filename else 'pdf'
    unique_filename = f"{patient_id}_{uuid.uuid4().hex[:8]}.{file_ext}"
    
    content = await file.read()
    
    try:
        file_url = upload_to_supabase(content, unique_filename, REPORTS_BUCKET, content_type=file.content_type)
    except Exception as e:
        print(f"ERROR: Supabase upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Bucket upload failed: {str(e)}")

    h_id = doctor.hospital_id
    if not h_id:
        first_hosp = db.query(Hospital).first()
        h_id = first_hosp.id if first_hosp else None
    
    report_data = {
        "patient_id": patient_id,
        "title": report_name,
        "type": report_type,
        "summary": summary,
        "file_url": file_url,
        "hospital_id": h_id
    }
    
    return storage.add_medical_report(db, report_data)

@router.get("/patient-timeline/{patient_id}", response_model=PatientTimeline)
def get_timeline(
    patient_id: UUID,
    db: Session = Depends(get_db),
    _user: Profile = Depends(require_roles("doctor", "nurse"))
):
    return storage.get_patient_timeline(db, patient_id)
