from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class AttachmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    file_type: str
    original_filename: str
    file_path: str
    mime_type: str
    file_size_bytes: int
    ai_metadata: Optional[Dict[str, Any]] = None
    uploaded_at: datetime


class StatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    changed_by_name: Optional[str] = None
    old_status: Optional[str] = None
    new_status: str
    note: Optional[str] = None
    created_at: datetime


class RemarkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    author_name: str
    author_role: str
    remark: str
    is_internal: bool
    created_at: datetime


class MasterIncidentBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_code: str
    title: str
    category: str
    status: str
    priority: int
    complaint_count: int
    dtr_identifier: Optional[str] = None


class DivisionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    district: str
    circle: Optional[str] = None
    address: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_sample_location: bool = False
    is_active: bool = True


class OfficialBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    division_id: Optional[int] = None


class ComplaintCreate(BaseModel):
    consumer_name: str = Field(..., min_length=2, max_length=150)
    consumer_number: Optional[str] = Field(None, max_length=64)
    phone: str = Field(..., min_length=7, max_length=20)
    category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=10, max_length=4000)
    original_language: Optional[str] = Field("en", max_length=40)
    district: str = Field(..., min_length=2, max_length=100)
    division_id: Optional[int] = None
    location_text: str = Field(..., min_length=3, max_length=500)
    dtr_identifier: Optional[str] = Field(None, max_length=80)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    is_emergency: bool = False
    ai_image_analysis: Optional[Dict[str, Any]] = None
    ai_audio_transcript: Optional[str] = None
    ai_analysis: Optional[Dict[str, Any]] = None


class ComplaintStatusUpdate(BaseModel):
    status: str = Field(..., min_length=2, max_length=30)
    note: Optional[str] = Field(None, max_length=1000)
    rejection_reason: Optional[str] = Field(None, max_length=1000)
    human_safety_verified: bool = False


class ComplaintAssignRequest(BaseModel):
    division_id: Optional[int] = None
    assigned_official_id: Optional[int] = None
    priority: Optional[int] = Field(None, ge=0, le=3)
    note: Optional[str] = Field(None, max_length=500)


class ComplaintRemarkCreate(BaseModel):
    remark: str = Field(..., min_length=2, max_length=2000)
    is_internal: bool = False


class ComplaintDuplicateReview(BaseModel):
    duplicate_status: str = Field(..., pattern="^(unique|suspected_duplicate|confirmed_duplicate)$")
    note: Optional[str] = Field(None, max_length=500)


class ComplaintSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference_number: str
    consumer_name: str
    consumer_number: Optional[str] = None
    phone: str
    category: str
    district: str
    location_text: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_emergency: bool
    requires_human_verification: bool
    priority: int
    status: str
    duplicate_status: str
    duplicate_score: Optional[float] = None
    sla_due_at: Optional[datetime] = None
    sla_breached: bool
    predicted_restoration_hours: Optional[float] = None
    sla_breach_risk: Optional[float] = None
    is_sample_data: bool = False
    division: Optional[DivisionOut] = None
    assigned_official: Optional[OfficialBrief] = None
    master_incident: Optional[MasterIncidentBrief] = None
    created_at: datetime
    updated_at: datetime


class ComplaintDetailOut(ComplaintSummaryOut):
    description: str
    original_language: Optional[str] = None
    translated_description: Optional[str] = None
    dtr_identifier: Optional[str] = None
    priority_reason: Optional[str] = None
    rejection_reason: Optional[str] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    ml_prediction_meta: Optional[Dict[str, Any]] = None
    ai_analysis: Optional[Dict[str, Any]] = None
    ai_image_analysis: Optional[Dict[str, Any]] = None
    ai_audio_transcript: Optional[str] = None
    attachments: List[AttachmentOut] = []
    status_history: List[StatusHistoryOut] = []
    remarks: List[RemarkOut] = []
    linked_complaints: List[ComplaintSummaryOut] = []
