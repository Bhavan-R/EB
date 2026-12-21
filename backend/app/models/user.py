from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, CheckConstraint
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('citizen', 'official', 'admin')", name="ck_users_role"),
    )

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    phone = Column(String(20), nullable=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="citizen", index=True)
    consumer_number = Column(String(64), nullable=True, index=True)
    district = Column(String(100), nullable=True)
    division_id = Column(Integer, ForeignKey("electricity_divisions.id", ondelete="SET NULL"), nullable=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_demo_account = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    division = relationship("ElectricityDivision", back_populates="officials")
    complaints = relationship("Complaint", back_populates="user", foreign_keys="Complaint.user_id")
    assigned_complaints = relationship(
        "Complaint", back_populates="assigned_official", foreign_keys="Complaint.assigned_official_id"
    )
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    remarks = relationship("OfficialRemark", back_populates="author")
