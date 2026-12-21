from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import get_optional_user
from app.database.connection import get_db
from app.models.complaint import Complaint
from app.models.division import ElectricityDivision
from app.models.user import User

router = APIRouter(prefix="/locations", tags=["GIS & Locations"])


@router.get("/divisions")
def list_division_locations(db: Session = Depends(get_db)):
    divisions = (
        db.query(ElectricityDivision)
        .filter(ElectricityDivision.is_active.is_(True))
        .order_by(ElectricityDivision.district.asc(), ElectricityDivision.name.asc())
        .all()
    )
    return {
        "has_sample_coordinates": any(d.is_sample_location for d in divisions),
        "items": [
            {
                "id": d.id,
                "code": d.code,
                "name": d.name,
                "district": d.district,
                "circle": d.circle,
                "contact_phone": d.contact_phone,
                "latitude": d.latitude,
                "longitude": d.longitude,
                "is_sample_location": d.is_sample_location,
            }
            for d in divisions
        ],
    }


@router.get("/complaints")
def list_complaint_locations(
    category: Optional[str] = Query(None),
    priority: Optional[int] = Query(None, ge=0, le=3),
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = Query(None, max_length=100),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Return GIS markers for complaints with coordinates.

    For unauthenticated visitors or citizens, omits personal phone/consumer details
    to protect consumer privacy while keeping live map monitoring useful.
    """
    query = (
        db.query(Complaint)
        .options(joinedload(Complaint.division))
        .filter(Complaint.latitude.isnot(None), Complaint.longitude.isnot(None))
    )
    if category:
        query = query.filter(Complaint.category == category)
    if priority is not None:
        query = query.filter(Complaint.priority == priority)
    if status_filter:
        query = query.filter(Complaint.status == status_filter)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Complaint.location_text.ilike(term))
            | (Complaint.district.ilike(term))
            | (Complaint.reference_number.ilike(term))
        )

    complaints = query.order_by(Complaint.priority.asc(), Complaint.created_at.desc()).limit(500).all()
    is_staff = bool(current_user and current_user.role in ("official", "admin"))

    return {
        "has_sample_data": any(c.is_sample_data for c in complaints),
        "count": len(complaints),
        "items": [
            {
                "id": c.id if is_staff or (current_user and c.user_id == current_user.id) else None,
                "reference_number": c.reference_number,
                "category": c.category,
                "district": c.district,
                "division_name": c.division.name if c.division else None,
                "location_text": c.location_text,
                "latitude": c.latitude,
                "longitude": c.longitude,
                "priority": c.priority,
                "status": c.status,
                "is_emergency": c.is_emergency,
                "duplicate_status": c.duplicate_status,
                "is_sample_data": c.is_sample_data,
                "created_at": c.created_at,
                "can_view_details": is_staff or bool(current_user and c.user_id == current_user.id),
            }
            for c in complaints
        ],
    }
