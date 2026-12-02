from pydantic import BaseModel, EmailStr
from typing import Optional


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str
    role: Optional[str] = "patient" # 'patient', 'doctor', 'nurse', 'admin'
    department: Optional[str] = "General"
    phone: Optional[str] = None
    age: Optional[int] = None
    hospital_id: Optional[str] = None


class UserProfileResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    department: Optional[str] = "General"
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    hospital_id: Optional[str] = None


class LoginResponse(BaseModel):
    token: str
    id: str
    name: str
    email: str
    role: str
    department: Optional[str] = "General"
    hospital_id: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

