from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class MasterIncident(Base):
    __tablename__ = "master_incidents"

    id = Column(Integer, primary_key=True, index=True)
    incident_code = Column(String(40), unique=True, nullable=False, index=True)
    title = Column(String(255), nullable=False)
    category = Column(String(80), nullable=False, index=True)
    district = Column(String(100), nullable=True, index=True)
    division_id = Column(Integer, ForeignKey("electricity_divisions.id", ondelete="SET NULL"), nullable=True, index=True)
    dtr_identifier = Column(String(80), nullable=True, index=True)
    center_latitude = Column(Float, nullable=True)
    center_longitude = Column(Float, nullable=True)
    priority = Column(Integer, nullable=False, default=3, index=True)
    status = Column(String(30), nullable=False, default="Open", index=True)
    complaint_count = Column(Integer, nullable=False, default=1)
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    division = relationship("ElectricityDivision", back_populates="master_incidents")
    complaints = relationship("Complaint", back_populates="master_incident")
