from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from uuid import UUID

class CompanyBase(BaseModel):
    name: str
    business_number: Optional[str] = None
    type: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None

class CompanyCreate(CompanyBase):
    pass

class Company(CompanyBase):
    id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: str = "client"

class UserCreate(UserBase):
    password: str
    company_id: Optional[UUID] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    company_id: Optional[UUID] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None

class User(UserBase):
    id: UUID
    company_id: Optional[UUID] = None
    is_active: bool
    is_verified: bool
    email_verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    company: Optional[Company] = None

    class Config:
        from_attributes = True

class UserInDB(User):
    password_hash: str
