from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from uuid import UUID

class MedicalReportBase(BaseModel):
    report_name: Optional[str] = Field(None, validation_alias="medical_details", serialization_alias="report_name")
    report_type: Optional[str] = Field("General", alias="type")
    medical_details: Optional[str] = None
    file_url: Optional[str] = None
    report_date: Optional[datetime] = None

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

class MedicalReportCreate(BaseModel):
    patient_id: UUID
    hospital_id: UUID
    file_url: str
    medical_details: Optional[str] = None

class MedicalReport(MedicalReportBase):
    id: UUID
    patient_id: UUID
    created_at: datetime

class PatientTimeline(BaseModel):
    patient_id: UUID
    medical_reports: List[MedicalReport]
