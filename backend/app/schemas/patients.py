from typing import Optional

from pydantic import BaseModel


class PatientCreate(BaseModel):
    name: str
    age: int
    department: Optional[str] = "General"
    bpm: Optional[str] = "N/A"
    temp: Optional[str] = "N/A"
    spo2: Optional[str] = "N/A"
    clinicalStatus: str
    subscriptionExpiry: str
    bed: Optional[str] = "Unassigned"
    medicalHistory: Optional[str] = None


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    department: Optional[str] = None
    bpm: Optional[str] = None
    temp: Optional[str] = None
    spo2: Optional[str] = None
    clinicalStatus: Optional[str] = None
    subscriptionExpiry: Optional[str] = None
    bed: Optional[str] = None
    medicalHistory: Optional[str] = None


class Patient(BaseModel):
    id: str
    name: str
    age: Optional[int] = None
    department: Optional[str] = "General"
    bpm: Optional[str] = "N/A"
    temp: Optional[str] = "N/A"
    spo2: Optional[str] = "N/A"
    lastCheckIn: Optional[str] = None
    clinicalStatus: Optional[str] = "Stable"
    subscriptionExpiry: Optional[str] = None
    bed: Optional[str] = "Unassigned"

    class Config:
        from_attributes = True

class AlertResolution(BaseModel):
    recommendation: Optional[str] = None

class PrescriptionCreate(BaseModel):
    medicine_name: str
    dosage: Optional[str] = None
    duration: Optional[str] = None
    instructions: Optional[str] = None

class PrescriptionSchema(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    hospital_id: Optional[str]
    medicine_name: str
    dosage: Optional[str]
    duration: Optional[str]
    instructions: Optional[str]
    is_active: bool
    prescribed_date: str

    class Config:
        from_attributes = True
