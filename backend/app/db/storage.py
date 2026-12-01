from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from uuid import UUID
from datetime import datetime
from .models import (
    Profile, Bed, Admission, MedicalReport, 
    VitalsLog, ActivityLog, EmergencyAlert, Prescription, MedicationLog, Hospital, Subscription
)
from ..schemas.patients import PatientCreate, PatientUpdate, PrescriptionCreate

def _get_default_hospital_id(db: Session):
    import uuid
    hospital = db.query(Hospital).first()
    if hospital:
        return hospital.id
    new_hosp = Hospital(
        id=uuid.uuid4(),
        name="OptiCare Central Hospital",
        contact_email="contact@opticare.health",
        contact_phone="+1-800-OPTICARE"
    )
    db.add(new_hosp)
    db.flush()
    return new_hosp.id

def get_all_patients(db: Session):
    """Return all patients as dicts matching the Patient Pydantic schema."""
    # Left-join with active admission + bed so we can populate `bed`
    results = db.query(Profile, Bed.bed_number).outerjoin(
        Admission, (Profile.id == Admission.patient_id) & (Admission.status == "active")
    ).outerjoin(
        Bed, Admission.bed_id == Bed.id
    ).filter(Profile.role == "patient").all()

    patients = []
    for profile, bed_number in results:
        patients.append({
            "id": str(profile.id),
            "name": profile.full_name,
            "age": profile.age,
            "department": profile.department or "General",
            "bpm": profile.bpm or "N/A",
            "temp": profile.temp or "N/A",
            "spo2": profile.spo2 or "N/A",
            "lastCheckIn": profile.updated_at.isoformat() if profile.updated_at else None,
            "clinicalStatus": profile.clinical_status or "Stable",
            "subscriptionExpiry": profile.subscription_expiry,
            "bed": bed_number or "Unassigned",
        })
    return patients

def get_active_patients(db: Session, ward_name: str = None):
    # Joining with Admission to find active ones
    # AND joining with Subscription to check if it's active!
    query = db.query(Profile, Bed.ward_name, Bed.bed_number, Subscription.end_date).join(
        Admission, Profile.id == Admission.patient_id
    ).join(
        Bed, Admission.bed_id == Bed.id
    ).join(
        Subscription, Profile.id == Subscription.patient_id
    ).filter(
        Admission.status == "active",
        Subscription.end_date >= datetime.now()
    )
    
    if ward_name:
        query = query.filter(Bed.ward_name == ward_name)
        
    results = query.all()
    
    patients = []
    for profile, ward, bed, sub_expiry in results:
        patients.append({
            "id": str(profile.id),
            "name": profile.full_name,
            "age": profile.age,
            "gender": "M",
            "ward": ward,
            "bed": bed,
            "status": profile.clinical_status or "Stable",
            "clinicalStatus": profile.clinical_status or "Stable",
            "bpm": profile.bpm or "0",
            "temp": profile.temp or "0",
            "spo2": profile.spo2 or "0",
            "subscriptionExpiry": sub_expiry.isoformat() if sub_expiry else None,
            "lastCheckIn": profile.updated_at.isoformat() if profile.updated_at else None,
        })
    return patients

def add_patient(db: Session, patient: PatientCreate):
    try:
        # Mapping Pydantic CamelCase to SQLAlchemy snake_case
        data = patient.dict()
        
        # Critical mappings
        full_name = data.pop("name")
        clinical_status = data.pop("clinicalStatus")
        subscription_expiry = data.pop("subscriptionExpiry", None)
        
        # Get valid hospital_id from the DB
        h_id = _get_default_hospital_id(db)
        
        # Generate a unique dummy email if not provided to satisfy the NOT NULL constraint
        import uuid
        p_id = uuid.uuid4()
        email = data.pop("email", f"patient_{p_id.hex[:8]}@virtualhospital.com")

        # Remove fields that don't belong to Profile model
        profile_fields = {
            "id": p_id,
            "full_name": full_name,
            "email": email,
            "clinical_status": clinical_status,
            "subscription_expiry": subscription_expiry,
            "role": "patient",
            "hospital_id": h_id,
        }
        
        # Add other direct fields
        for k in ["age", "bpm", "temp", "spo2", "department"]:
            if k in data:
                profile_fields[k] = data[k]

        db_patient = Profile(**profile_fields)
        
        # If the DB requires ID to be in auth.users, this will fail.
        # We try to generate a random one, but it might hit FK constraint.
        db.add(db_patient)
        db.commit()
        db.refresh(db_patient)
        
        # --- NEW: Create Subscription ---
        new_subscription = Subscription(
            patient_id=db_patient.id,
            hospital_id=h_id,
            end_date=datetime.fromisoformat(subscription_expiry) if subscription_expiry else datetime.now(),
            payment_status="paid"
        )
        db.add(new_subscription)
        
        # --- NEW: Handle Bed Admission ---
        bed_no = data.get("bed")
        if bed_no and bed_no != "Unassigned":
            assigned_bed = db.query(Bed).filter(Bed.bed_number == bed_no, Bed.hospital_id == h_id).first()
            
            # If bed doesn't exist, let's CREATE it!
            if not assigned_bed:
                assigned_bed = Bed(
                    hospital_id=h_id,
                    bed_number=bed_no,
                    ward_name=profile_fields.get("department", "General"),
                    is_occupied=True
                )
                db.add(assigned_bed)
                db.flush() # Get the bed ID
            
            # Mark Bed as occupied
            assigned_bed.is_occupied = True
            
            # Create Admission record
            new_admission = Admission(
                patient_id=db_patient.id,
                bed_id=assigned_bed.id,
                hospital_id=h_id,
                status="active"
            )
            db.add(new_admission)
        
        db.commit()
        
        # Return as dict matching the Patient Pydantic schema to avoid validation error
        return {
            "id": str(db_patient.id),
            "name": db_patient.full_name,
            "age": db_patient.age,
            "department": db_patient.department or "General",
            "bpm": db_patient.bpm or "N/A",
            "temp": db_patient.temp or "N/A",
            "spo2": db_patient.spo2 or "N/A",
            "clinicalStatus": db_patient.clinical_status or "Stable",
            "subscriptionExpiry": db_patient.subscription_expiry,
            "bed": data.get("bed", "Unassigned"),
        }
    except Exception as e:
        db.rollback()
        print(f"ERROR adding patient: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database Error: {str(e)}")

def update_patient(db: Session, patient_id: str, updates: PatientUpdate):
    import uuid
    db_patient = db.query(Profile).filter(Profile.id == uuid.UUID(patient_id)).first()
    if not db_patient:
        return None
        
    update_data = updates.dict(exclude_unset=True)
    
    # Manual Mapping for Update
    if "name" in update_data:
        db_patient.full_name = update_data.pop("name")
    if "clinicalStatus" in update_data:
        db_patient.clinical_status = update_data.pop("clinicalStatus")
    if "subscriptionExpiry" in update_data:
        expiry_str = update_data.get("subscriptionExpiry")
        db_patient.subscription_expiry = expiry_str
        sub = db.query(Subscription).filter(Subscription.patient_id == db_patient.id).first()
        if sub:
            sub.end_date = datetime.fromisoformat(expiry_str)

    # Apply remaining direct fields
    for key, value in update_data.items():
        if hasattr(db_patient, key) and key not in ["name", "clinicalStatus", "subscriptionExpiry"]:
            setattr(db_patient, key, value)
            
    db.commit()
    db.refresh(db_patient)
    
    # Return as dict matching the Patient Pydantic schema
    return {
        "id": str(db_patient.id),
        "name": db_patient.full_name,
        "age": db_patient.age,
        "department": db_patient.department or "General",
        "bpm": db_patient.bpm or "N/A",
        "temp": db_patient.temp or "N/A",
        "spo2": db_patient.spo2 or "N/A",
        "clinicalStatus": db_patient.clinical_status or "Stable",
        "subscriptionExpiry": db_patient.subscription_expiry,
        "bed": update_data.get("bed", "Unassigned"),
    }

def get_vitals_history(db: Session, patient_id: str):
    import uuid
    return db.query(VitalsLog).filter(
        VitalsLog.patient_id == uuid.UUID(patient_id)
    ).order_by(VitalsLog.created_at.asc()).all()

def add_vitals_log(db: Session, patient_id: str, bpm: str, temp: str, spo2: str):
    import uuid
    pid = uuid.UUID(patient_id)
    log = VitalsLog(patient_id=pid, bpm=bpm, temp=temp, spo2=spo2)
    db.add(log)
    
    # Also update the patient's current vitals in Profile
    patient = db.query(Profile).filter(Profile.id == pid).first()
    if patient:
        patient.bpm = bpm
        patient.temp = temp
        patient.spo2 = spo2
        
        # --- AUTOMATIC ALERT TRIGGER ---
        is_critical = False
        reasons = []
        
        try:
            bpm_val = int(bpm)
            if bpm_val > 120 or bpm_val < 50:
                is_critical = True
                reasons.append(f"Abnormal BPM: {bpm}")
                
            spo2_val = int(spo2)
            if spo2_val < 90:
                is_critical = True
                reasons.append(f"Low SpO2: {spo2}%")
                
            temp_val = float(temp)
            if temp_val > 103 or temp_val < 95:
                is_critical = True
                reasons.append(f"Abnormal Temp: {temp}F")
        except:
            pass # Skip if values aren't numeric
            
        if is_critical:
            # Check if there's already an active alert for this person to avoid flooding
            existing = db.query(EmergencyAlert).filter(
                EmergencyAlert.patient_id == pid,
                EmergencyAlert.status == "active"
            ).first()
            
            if not existing:
                alert = EmergencyAlert(
                    patient_id=pid,
                    hospital_id=patient.hospital_id,
                    message=f"Critical Vitals Detected: {', '.join(reasons)}",
                    status="active"
                )
                db.add(alert)
                # Also log to activity
                add_activity_log(db, actor_name="System", action=f"Automatic Alert for {patient.full_name}", status="danger", patient_id=patient_id)
        
    db.commit()
    db.refresh(log)
    return log

def get_vitals_stream_count(db: Session):
    return db.query(VitalsLog).count()

def add_medical_report(db: Session, data: dict):
    """Save medical report (Matches SQL schema)"""
    # SQL schema has medical_details, file_url
    # We map 'title' or 'summary' to medical_details to preserve information
    details = f"{data.get('title', '')} - {data.get('summary', '')}".strip(" -")
    
    report = MedicalReport(
        patient_id=data['patient_id'],
        hospital_id=data['hospital_id'],
        file_url=data['file_url'],
        medical_details=details
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

def get_patient_timeline(db: Session, patient_id: UUID):
    """Fetch medical reports for a patient"""
    medical_reports = db.query(MedicalReport).filter(
        MedicalReport.patient_id == patient_id
    ).order_by(MedicalReport.created_at.desc()).all()
    
    return {
        "patient_id": patient_id,
        "medical_reports": medical_reports
    }

def get_active_alerts(db: Session):
    results = db.query(EmergencyAlert, Profile.full_name).join(
        Profile, EmergencyAlert.patient_id == Profile.id
    ).filter(EmergencyAlert.status == "active").all()

    alerts = []
    for alert, patient_name in results:
        alerts.append({
            "id": str(alert.id),
            "patient_id": str(alert.patient_id),
            "patient_name": patient_name,
            "message": alert.message,
            "status": alert.status,
            "doctor_recommendation": alert.doctor_recommendation,
            "created_at": alert.alert_time.isoformat() if alert.alert_time else None,
            "resolved_at": alert.resolved_time.isoformat() if alert.resolved_time else None,
        })
    return alerts

def resolve_alert(db: Session, alert_id: str, doctor_id: str, recommendation: str):
    import uuid
    alert = db.query(EmergencyAlert).filter(EmergencyAlert.id == uuid.UUID(alert_id)).first()
    if alert:
        alert.status = "resolved"
        alert.resolved_time = datetime.now()
        alert.resolved_by = uuid.UUID(doctor_id) if doctor_id else None
        alert.doctor_recommendation = recommendation
        db.commit()
    return alert

def add_prescription(db: Session, patient_id: str, doctor_id: str, p: PrescriptionCreate):
    import uuid
    # Fetch doctor profile to get the correct hospital_id
    doc = db.query(Profile).filter(Profile.id == uuid.UUID(doctor_id)).first() if doctor_id else None
    h_id = doc.hospital_id if (doc and doc.hospital_id) else _get_default_hospital_id(db)

    prescription = Prescription(
        patient_id=uuid.UUID(patient_id),
        doctor_id=uuid.UUID(doctor_id) if doctor_id else None,
        hospital_id=h_id,
        medicine_name=p.medicine_name,
        dosage=p.dosage,
        duration=p.duration,
        instructions=p.instructions
    )
    db.add(prescription)
    db.commit()
    db.refresh(prescription)
    return prescription

def get_patient_prescriptions(db: Session, patient_id: str):
    import uuid
    return db.query(Prescription).filter(
        Prescription.patient_id == uuid.UUID(patient_id),
        Prescription.is_active == True
    ).all()

def add_activity_log(db: Session, actor_name: str, action: str, status: str = "info", patient_id: str = None):
    import uuid
    log = ActivityLog(
        actor_name=actor_name,
        action=action,
        status=status,
        patient_id=uuid.UUID(patient_id) if patient_id else None
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

def get_recent_activities(db: Session, limit: int = 10):
    return db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit).all()

def discharge_patient(db: Session, patient_id: str):
    """
    1. Set Admission status to 'discharged'
    2. Set Bed is_occupied to False
    """
    import uuid
    pid = uuid.UUID(patient_id)
    
    # 1. Update Admission
    admission = db.query(Admission).filter(
        Admission.patient_id == pid,
        Admission.status == "active"
    ).first()
    
    if admission:
        admission.status = "discharged"
        # 2. Update Bed
        bed = db.query(Bed).filter(Bed.id == admission.bed_id).first()
        if bed:
            bed.is_occupied = False
            
        db.commit()
        # Log it
        p = db.query(Profile).filter(Profile.id == pid).first()
        add_activity_log(db, actor_name="Ward Staff", action=f"Discharged patient {p.full_name if p else patient_id}", status="neutral", patient_id=patient_id)
        return True
    return False

def add_medication_log(db: Session, prescription_id: str, administered_by: str, status: str = "given", notes: str = None):
    import uuid
    # Get prescription to get hospital_id
    presc = db.query(Prescription).filter(Prescription.id == uuid.UUID(prescription_id)).first()
    if not presc:
        return None
        
    log = MedicationLog(
        prescription_id=uuid.UUID(prescription_id),
        administered_by=uuid.UUID(administered_by) if administered_by else None,
        hospital_id=presc.hospital_id,
        status=status,
        notes=notes
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

def get_medication_history(db: Session, patient_id: str):
    """Fetch logs for all prescriptions of this patient"""
    import uuid
    # Join MedicationLog with Prescription to filter by patient_id
    return db.query(MedicationLog).join(
        Prescription, MedicationLog.prescription_id == Prescription.id
    ).filter(Prescription.patient_id == uuid.UUID(patient_id)).order_by(MedicationLog.administered_at.desc()).all()
