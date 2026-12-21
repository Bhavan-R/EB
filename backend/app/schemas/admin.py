from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AdminUserCreateOfficial(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=150)
    phone: Optional[str] = Field(None, max_length=20)
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field("official", pattern="^(official|admin|citizen)$")
    district: Optional[str] = None
    division_id: Optional[int] = None


class AdminUserUpdate(BaseModel):
    role: Optional[str] = Field(None, pattern="^(citizen|official|admin)$")
    division_id: Optional[int] = None
    district: Optional[str] = None
    is_active: Optional[bool] = None


class DivisionCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=32)
    name: str = Field(..., min_length=2, max_length=150)
    district: str = Field(..., min_length=2, max_length=100)
    circle: Optional[str] = None
    address: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    is_sample_location: bool = False


class DivisionUpdate(BaseModel):
    name: Optional[str] = None
    district: Optional[str] = None
    circle: Optional[str] = None
    address: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    is_active: Optional[bool] = None


class AppSettingUpdate(BaseModel):
    value: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
