from collections import Counter, defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_optional_user, require_roles
from app.database.connection import get_db
from app.ml.predict import ml_predictor
from app.models.complaint import Complaint
from app.models.division import ElectricityDivision
from app.models.user import User

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview")
def analytics_overview(
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Aggregate summary counts safe for landing page demo metrics & dashboards."""
    complaints = db.query(Complaint).all()
    divisions = db.query(ElectricityDivision).filter(ElectricityDivision.is_active.is_(True)).count()

    status_counts = Counter(c.status for c in complaints)
    priority_counts = Counter(c.priority for c in complaints)
    district_counts = Counter(c.district for c in complaints)

    return {
        "is_demonstration_data": any(c.is_sample_data for c in complaints) or len(complaints) > 0,
        "total_complaints": len(complaints),
        "open_complaints": sum(
            v for k, v in status_counts.items() if k in ("Submitted", "Under Review", "Assigned", "In Progress")
        ),
        "resolved_complaints": sum(v for k, v in status_counts.items() if k in ("Resolved", "Closed")),
        "emergency_complaints": sum(1 for c in complaints if c.priority == 0),
        "active_divisions": divisions,
        "status_breakdown": [{"status": k, "count": v} for k, v in status_counts.items()],
        "priority_breakdown": [
            {"priority": f"P{p}", "label": lbl, "count": priority_counts.get(p, 0)}
            for p, lbl in ((0, "Emergency"), (1, "Critical"), (2, "High"), (3, "Normal"))
        ],
        "district_breakdown": [
            {"district": k, "count": v} for k, v in district_counts.most_common(10)
        ],
    }


@router.get("/categories")
def analytics_categories(
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    query = db.query(Complaint)
    if current_user.role == "official" and current_user.division_id:
        query = query.filter(Complaint.division_id == current_user.division_id)
    complaints = query.all()
    counts = Counter(c.category for c in complaints)
    return {
        "is_demonstration_data": any(c.is_sample_data for c in complaints),
        "categories": [
            {"category": k, "count": v}
            for k, v in counts.most_common()
        ],
    }


@router.get("/sla")
def analytics_sla(
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    query = db.query(Complaint)
    if current_user.role == "official" and current_user.division_id:
        query = query.filter(Complaint.division_id == current_user.division_id)
    complaints = query.all()
    now = datetime.now(timezone.utc)

    by_priority = defaultdict(lambda: {"total": 0, "within_sla": 0, "breached": 0})
    for c in complaints:
        bucket = by_priority[f"P{c.priority}"]
        bucket["total"] += 1
        breached = bool(c.sla_breached)
        if not breached and c.status in ("Submitted", "Under Review", "Assigned", "In Progress") and c.sla_due_at:
            due = c.sla_due_at if c.sla_due_at.tzinfo else c.sla_due_at.replace(tzinfo=timezone.utc)
            breached = now > due
        if breached:
            bucket["breached"] += 1
        else:
            bucket["within_sla"] += 1

    total = len(complaints)
    total_breached = sum(b["breached"] for b in by_priority.values())
    compliance_rate = round(((total - total_breached) / total) * 100.0, 1) if total else None

    return {
        "is_demonstration_data": any(c.is_sample_data for c in complaints),
        "total_complaints": total,
        "total_breached": total_breached,
        "sla_compliance_percent": compliance_rate,
        "by_priority": [
            {"priority": k, **v} for k, v in sorted(by_priority.items())
        ],
        "ml_model_status": ml_predictor.get_metadata(),
    }


@router.get("/ml-status")
def analytics_ml_status():
    return ml_predictor.get_metadata()
