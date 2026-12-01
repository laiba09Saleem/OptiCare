import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List

from ..core.deps import require_roles
from ..db.database import get_db
from ..db import storage
from ..db.models import Profile, Hospital
from ..schemas.reports import MedicalReport, PatientTimeline

router = APIRouter()
REPORTS_BUCKET = os.getenv("SUPABASE_REPORTS_BUCKET", "reports")

@router.get("/reports")
def list_reports(_user: Profile = Depends(require_roles("doctor", "nurse"))):
    return [
        {"id": "R-1001", "title": "Daily Vitals Summary", "author": "Dr. Khan", "type": "Clinical", "date": "2026-04-28"},
        {"id": "R-1002", "title": "Critical Alert — Bed 07B", "author": "Dr. Iqbal", "type": "Emergency", "date": "2026-04-28"},
        {"id": "R-1003", "title": "Weekly Ward Performance", "author": "Admin", "type": "Admin", "date": "2026-04-27"},
    ]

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
