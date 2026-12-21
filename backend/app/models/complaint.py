from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


COMPLAINT_CATEGORIES = (
    "Power outage",
    "Transformer failure",
    "Broken electricity pole",
    "Exposed live wire",
    "Fallen tree on electrical lines",
    "Voltage fluctuation",
    "Damaged electrical equipment",
    "Other",
)

COMPLAINT_STATUSES = (
    "Submitted",
    "Under Review",
    "Assigned",
    "In Progress",
    "Resolved",
    "Closed",
    "Rejected",
)


class Complaint(Base):
    __tablename__ = "complaints"
    __table_args__ = (
        CheckConstraint("priority IN (0, 1, 2, 3)", name="ck_complaints_priority"),
        CheckConstraint(
            "status IN ('Submitted','Under Review','Assigned','In Progress','Resolved','Closed','Rejected')",
            name="ck_complaints_status",
        ),
        CheckConstraint(
            "duplicate_status IN ('unique','suspected_duplicate','confirmed_duplicate')",
            name="ck_complaints_duplicate_status",
        ),
        Index("ix_complaints_district_status", "district", "status"),
        Index("ix_complaints_division_priority", "division_id", "priority"),
        Index("ix_complaints_lat_lng", "latitude", "longitude"),
    )

    id = Column(Integer, primary_key=True, index=True)
    reference_number = Column(String(40), unique=True, nullable=False, index=True)

    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    consumer_name = Column(String(150), nullable=False)
    consumer_number = Column(String(64), nullable=True, index=True)
    phone = Column(String(20), nullable=False)

    category = Column(String(80), nullable=False, index=True)
    description = Column(Text, nullable=False)
    original_language = Column(String(40), nullable=True, default="en")
    translated_description = Column(Text, nullable=True)

    district = Column(String(100), nullable=False, index=True)
    division_id = Column(Integer, ForeignKey("electricity_divisions.id", ondelete="SET NULL"), nullable=True, index=True)
    assigned_official_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    location_text = Column(Text, nullable=False)
    dtr_identifier = Column(String(80), nullable=True, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    is_sample_data = Column(Boolean, default=False, nullable=False)

    is_emergency = Column(Boolean, default=False, nullable=False, index=True)
    requires_human_verification = Column(Boolean, default=False, nullable=False)
    priority = Column(Integer, nullable=False, default=3, index=True)
    priority_reason = Column(Text, nullable=True)

    status = Column(String(30), nullable=False, default="Submitted", index=True)
    rejection_reason = Column(Text, nullable=True)

    # Duplicate detection & master incident linkage
    master_incident_id = Column(Integer, ForeignKey("master_incidents.id", ondelete="SET NULL"), nullable=True, index=True)
    duplicate_status = Column(String(30), nullable=False, default="unique", index=True)
    duplicate_score = Column(Float, nullable=True)

    # SLA tracking & ML predictions
    sla_due_at = Column(DateTime(timezone=True), nullable=True, index=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)
    sla_breached = Column(Boolean, default=False, nullable=False)
    predicted_restoration_hours = Column(Float, nullable=True)
    sla_breach_risk = Column(Float, nullable=True)
    ml_prediction_meta = Column(JSON, nullable=True)

    # Structured AI analysis metadata
    ai_analysis = Column(JSON, nullable=True)
    ai_image_analysis = Column(JSON, nullable=True)
    ai_audio_transcript = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="complaints", foreign_keys=[user_id])
    assigned_official = relationship("User", back_populates="assigned_complaints", foreign_keys=[assigned_official_id])
    division = relationship("ElectricityDivision", back_populates="complaints")
    master_incident = relationship("MasterIncident", back_populates="complaints")
    attachments = relationship("ComplaintAttachment", back_populates="complaint", cascade="all, delete-orphan")
    status_history = relationship(
        "ComplaintStatusHistory",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintStatusHistory.created_at.asc()",
    )
    remarks = relationship(
        "OfficialRemark",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="OfficialRemark.created_at.desc()",
    )
    notifications = relationship("Notification", back_populates="complaint", cascade="all, delete-orphan")
