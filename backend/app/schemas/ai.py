from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AnalyzeComplaintRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=4000)
    language_hint: Optional[str] = Field(None, max_length=40)
    district: Optional[str] = Field(None, max_length=100)


class AnalyzeComplaintResponse(BaseModel):
    available: bool
    provider: str
    model: Optional[str] = None
    category: str
    fault_description: str
    translated_summary: Optional[str] = None
    detected_language: Optional[str] = None
    location_references: List[str] = []
    severity: str
    suggested_priority: int
    emergency_indicators: List[str] = []
    requires_human_verification: bool = False
    suggested_department: str
    confidence_note: str
    raw_warning: Optional[str] = None


class AnalyzeImageResponse(BaseModel):
    available: bool
    provider: str
    model: Optional[str] = None
    detected_issue: str
    suggested_category: str
    description: str
    confidence_or_uncertainty: str
    severity: str
    suggested_priority: int
    requires_human_verification: bool = True
    recommended_action: str
    safety_disclaimer: str
    raw_warning: Optional[str] = None


class AnalyzeAudioResponse(BaseModel):
    available: bool
    provider: str
    model: Optional[str] = None
    transcript: str
    detected_language: Optional[str] = None
    translated_summary: Optional[str] = None
    suggested_category: Optional[str] = None
    severity: Optional[str] = None
    suggested_priority: Optional[int] = None
    location_references: List[str] = []
    confidence_note: str
    raw_warning: Optional[str] = None


class ChatHistoryItem(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=2000)


class ChatbotMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatHistoryItem] = Field(default_factory=list, max_length=20)
    language: Optional[str] = Field("en", max_length=20)


class ChatbotMessageResponse(BaseModel):
    reply: str
    available: bool
    provider: str
    model: Optional[str] = None
    safety_alert: bool = False
    suggested_actions: List[str] = []


class ChatbotStatusResponse(BaseModel):
    available: bool
    provider: str
    model: Optional[str] = None
    message: str
