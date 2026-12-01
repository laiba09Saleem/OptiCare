from sqlalchemy import Column, String, Integer, Boolean, ForeignKey, DateTime, Numeric, Text, Date, Time, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.sql import func
from .database import Base
import uuid

class Profile(Base):
    __tablename__ = "profiles"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=True)
    full_name = Column(String, nullable=False)
    role = Column(String, nullable=False, default="patient")
    phone = Column(String)
    avatar_url = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())
    age = Column(Integer)
    department = Column(String)
    clinical_status = Column(String)
    bpm = Column(String)
    temp = Column(String)
    spo2 = Column(String)
    subscription_expiry = Column(String)

class Hospital(Base):
    __tablename__ = "hospitals"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    address = Column(Text)
    contact_email = Column(String, unique=True, nullable=False)
    contact_phone = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

class Bed(Base):
    __tablename__ = "beds"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"))
    bed_number = Column(String, nullable=False)
    ward_name = Column(String, nullable=False)
    is_occupied = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Admission(Base):
    __tablename__ = "admissions"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    bed_id = Column(UUID(as_uuid=True), ForeignKey("beds.id"), nullable=False)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    admitted_by_doctor = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    assigned_nurse = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    admission_date = Column(DateTime(timezone=True), server_default=func.now())
    discharge_date = Column(DateTime(timezone=True), nullable=True)
    reason = Column(Text)
    status = Column(String, default="active")
    discharge_requested_by = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    discharge_requested_at = Column(DateTime(timezone=True), nullable=True)
    discharge_approved_by = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    discharge_approved_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class MedicalReport(Base):
    __tablename__ = "medical_reports"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"))
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"))
    file_url = Column(Text)
    medical_details = Column(Text) # SQL matches 'medical_details'
    report_date = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class VitalsLog(Base):
    __tablename__ = "vitals_logs"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"))
    bpm = Column(String)
    temp = Column(String)
    spo2 = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    actor_name = Column(String, nullable=False)
    action = Column(String, nullable=False)
    status = Column(String, default="info")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class EmergencyAlert(Base):
    __tablename__ = "emergency_alerts"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    alert_time = Column(DateTime(timezone=True), server_default=func.now())
    resolved_time = Column(DateTime(timezone=True), nullable=True)
    resolved_by = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    status = Column(String, default="active")
    message = Column(Text)
    doctor_recommendation = Column(Text)

class Appointment(Base):
    __tablename__ = "appointments"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    appointment_time = Column(DateTime(timezone=True), nullable=False)
    status = Column(String, default="scheduled")
    meeting_link = Column(Text)
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class DutyShift(Base):
    __tablename__ = "duty_shifts"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    staff_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    shift_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    shift_type = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class LabReport(Base):
    __tablename__ = "lab_reports"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    ordered_by = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    report_name = Column(String, nullable=False)
    file_url = Column(Text)
    result_summary = Column(Text)
    is_abnormal = Column(Boolean, default=False)
    report_date = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Prescription(Base):
    __tablename__ = "prescriptions"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"))
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"))
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"))
    medicine_name = Column(String, nullable=False)
    dosage = Column(String)
    duration = Column(String)
    instructions = Column(Text)
    is_active = Column(Boolean, default=True)
    prescribed_date = Column(DateTime(timezone=True), server_default=func.now())

class MedicationLog(Base):
    __tablename__ = "medication_logs"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    prescription_id = Column(UUID(as_uuid=True), ForeignKey("prescriptions.id"))
    administered_by = Column(UUID(as_uuid=True), ForeignKey("profiles.id"))
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"))
    administered_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, nullable=False)
    notes = Column(Text)

class Subscription(Base):
    __tablename__ = "subscriptions"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    start_date = Column(DateTime, server_default=func.now())
    end_date = Column(DateTime, nullable=False)
    amount = Column(Numeric)
    payment_status = Column(String, default="paid")
    payment_method = Column(String)
    transaction_id = Column(String)
    created_at = Column(DateTime, server_default=func.now())
