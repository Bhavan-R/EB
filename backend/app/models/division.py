from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class ElectricityDivision(Base):
    __tablename__ = "electricity_divisions"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, nullable=False, index=True)
    name = Column(String(150), nullable=False)
    district = Column(String(100), nullable=False, index=True)
    circle = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    contact_phone = Column(String(32), nullable=True)
    contact_email = Column(String(150), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    is_sample_location = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    officials = relationship("User", back_populates="division")
    complaints = relationship("Complaint", back_populates="division")
    master_incidents = relationship("MasterIncident", back_populates="division")
