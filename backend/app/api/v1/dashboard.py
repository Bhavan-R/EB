from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import require_roles
from app.database.connection import get_db
from app.ml.predict import ml_predictor
from app.models.complaint import Complaint
from app.models.division import ElectricityDivision
from app.models.master_incident import MasterIncident
from app.models.notification import Notification
from app.models.user import User
from app.schemas.complaint import ComplaintSummaryOut
from app.services.gemini_service import gemini_service

router = APIRouter(prefix="/dashboard", tags=["Dashboards"])


def _avg_resolution_hours(complaints: list[Complaint]) -> float | None:
    durations = []
    for c in complaints:
        if c.resolved_at and c.created_at:
            start = c.created_at if c.created_at.tzinfo else c.created_at.replace(tzinfo=timezone.utc)
            end = c.resolved_at if c.resolved_at.tzinfo else c.resolved_at.replace(tzinfo=timezone.utc)
            diff_h = (end - start).total_seconds() / 3600.0
            if diff_h >= 0:
                durations.append(diff_h)
    return round(sum(durations) / len(durations), 2) if durations else None


def _compute_kpis(complaints: list[Complaint]) -> dict:
    now = datetime.now(timezone.utc)
    open_statuses = {"Submitted", "Under Review", "Assigned", "In Progress"}
    resolved_statuses = {"Resolved", "Closed"}

    open_count = sum(1 for c in complaints if c.status in open_statuses)
    resolved_count = sum(1 for c in complaints if c.status in resolved_statuses)
    critical_count = sum(1 for c in complaints if c.priority in (0, 1) and c.status in open_statuses)
    p0_count = sum(1 for c in complaints if c.priority == 0 and c.status in open_statuses)

    sla_breaches = 0
    for c in complaints:
        if c.sla_breached:
            sla_breaches += 1
        elif c.status in open_statuses and c.sla_due_at:
            due = c.sla_due_at if c.sla_due_at.tzinfo else c.sla_due_at.replace(tzinfo=timezone.utc)
            if now > due:
                sla_breaches += 1

    duplicate_linked = sum(1 for c in complaints if c.duplicate_status != "unique")
    return {
        "total_complaints": len(complaints),
        "open_complaints": open_count,
        "pending_complaints": sum(1 for c in complaints if c.status in ("Submitted", "Under Review")),
        "in_progress_complaints": sum(1 for c in complaints if c.status in ("Assigned", "In Progress")),
        "resolved_complaints": resolved_count,
        "critical_complaints": critical_count,
        "emergency_p0_open": p0_count,
        "sla_breaches": sla_breaches,
        "duplicate_linked": duplicate_linked,
        "avg_resolution_hours": _avg_resolution_hours(complaints),
        "has_sample_data": any(c.is_sample_data for c in complaints),
    }


@router.get("/citizen")
def citizen_dashboard(
    current_user: User = Depends(require_roles(["citizen", "official", "admin"])),
    db: Session = Depends(get_db),
):
    complaints = (
        db.query(Complaint)
        .options(joinedload(Complaint.division), joinedload(Complaint.assigned_official), joinedload(Complaint.master_incident))
        .filter(Complaint.user_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    unread_notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .count()
    )
    return {
        "kpis": _compute_kpis(complaints),
        "recent_complaints": [ComplaintSummaryOut.model_validate(c) for c in complaints[:8]],
        "unread_notifications": unread_notifications,
    }


@router.get("/official")
def official_dashboard(
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    query = db.query(Complaint).options(
        joinedload(Complaint.division),
        joinedload(Complaint.assigned_official),
        joinedload(Complaint.master_incident),
    )
    if current_user.role == "official" and current_user.division_id:
        query = query.filter(Complaint.division_id == current_user.division_id)
    complaints = query.order_by(Complaint.priority.asc(), Complaint.created_at.desc()).all()

    incidents_query = db.query(MasterIncident)
    if current_user.role == "official" and current_user.division_id:
        incidents_query = incidents_query.filter(MasterIncident.division_id == current_user.division_id)
    active_incidents = incidents_query.order_by(MasterIncident.updated_at.desc()).limit(10).all()

    officials_query = db.query(User).filter(User.role.in_(["official", "admin"]), User.is_active.is_(True))
    if current_user.role == "official" and current_user.division_id:
        officials_query = officials_query.filter(User.division_id == current_user.division_id)
    officials = [{"id": o.id, "full_name": o.full_name, "email": o.email, "division_id": o.division_id} for o in officials_query.all()]

    return {
        "division_id": current_user.division_id,
        "division_name": current_user.division.name if current_user.division else "All Divisions",
        "kpis": _compute_kpis(complaints),
        "priority_alerts": [
            ComplaintSummaryOut.model_validate(c)
            for c in complaints
            if c.priority == 0 and c.status in ("Submitted", "Under Review", "Assigned", "In Progress")
        ][:5],
        "master_incidents": [
            {
                "id": inc.id,
                "incident_code": inc.incident_code,
                "title": inc.title,
                "category": inc.category,
                "priority": inc.priority,
                "status": inc.status,
                "complaint_count": inc.complaint_count,
                "dtr_identifier": inc.dtr_identifier,
            }
            for inc in active_incidents
        ],
        "assignable_officials": officials,
        "ml_status": ml_predictor.get_metadata(),
    }


@router.get("/admin")
def admin_dashboard(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    complaints = db.query(Complaint).all()
    total_users = db.query(User).count()
    total_citizens = db.query(User).filter(User.role == "citizen").count()
    total_officials = db.query(User).filter(User.role == "official").count()
    total_divisions = db.query(ElectricityDivision).count()
    total_incidents = db.query(MasterIncident).count()

    return {
        "kpis": _compute_kpis(complaints),
        "system_counts": {
            "total_users": total_users,
            "citizens": total_citizens,
            "officials": total_officials,
            "divisions": total_divisions,
            "master_incidents": total_incidents,
        },
        "ai_status": gemini_service.get_status(),
        "ml_status": ml_predictor.get_metadata(),
    }
