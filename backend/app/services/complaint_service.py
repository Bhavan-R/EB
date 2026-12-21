"""Business logic for complaint creation, access control, workflow transitions, and SLA checks."""
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.ml.predict import ml_predictor
from app.models.complaint import COMPLAINT_STATUSES, Complaint
from app.models.division import ElectricityDivision
from app.models.status_history import ComplaintStatusHistory
from app.models.user import User
from app.schemas.complaint import ComplaintCreate
from app.services.duplicate_service import evaluate_and_link_duplicate
from app.services.gemini_service import gemini_service
from app.services.notification_service import create_notification, notify_division_officials
from app.services.priority_service import compute_priority, compute_sla_due_at

VALID_TRANSITIONS = {
    "Submitted": {"Under Review", "Assigned", "Rejected"},
    "Under Review": {"Assigned", "In Progress", "Rejected"},
    "Assigned": {"In Progress", "Resolved", "Rejected"},
    "In Progress": {"Resolved", "Assigned"},
    "Resolved": {"Closed", "In Progress"},
    "Closed": set(),
    "Rejected": set(),
}


def generate_reference_number() -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m")
    token = uuid.uuid4().hex[:6].upper()
    return f"BV-{stamp}-{token}"


def resolve_division(db: Session, division_id: Optional[int], district: str) -> Optional[ElectricityDivision]:
    if division_id:
        div = db.query(ElectricityDivision).filter(ElectricityDivision.id == division_id).first()
        if div:
            return div
    return (
        db.query(ElectricityDivision)
        .filter(ElectricityDivision.district.ilike(district), ElectricityDivision.is_active.is_(True))
        .first()
    )


def create_complaint(db: Session, payload: ComplaintCreate, current_user: Optional[User]) -> Complaint:
    division = resolve_division(db, payload.division_id, payload.district)

    # Optionally run AI text analysis if not already supplied by frontend review step
    ai_analysis = payload.ai_analysis
    if ai_analysis is None and gemini_service.is_configured:
        ai_analysis = gemini_service.analyze_complaint(
            text=payload.description,
            language_hint=payload.original_language,
            district=payload.district,
        )

    priority, priority_reason, requires_verification = compute_priority(
        category=payload.category,
        description=payload.description,
        is_emergency=payload.is_emergency,
        ai_analysis=ai_analysis,
        ai_image_analysis=payload.ai_image_analysis,
    )

    now = datetime.now(timezone.utc)
    sla_due_at = compute_sla_due_at(priority, now)

    complaint = Complaint(
        reference_number=generate_reference_number(),
        user_id=current_user.id if current_user else None,
        consumer_name=payload.consumer_name.strip(),
        consumer_number=payload.consumer_number.strip() if payload.consumer_number else None,
        phone=payload.phone.strip(),
        category=payload.category.strip(),
        description=payload.description.strip(),
        original_language=payload.original_language or "en",
        translated_description=(ai_analysis or {}).get("translated_summary") if isinstance(ai_analysis, dict) else None,
        district=payload.district.strip(),
        division_id=division.id if division else None,
        location_text=payload.location_text.strip(),
        dtr_identifier=payload.dtr_identifier.strip() if payload.dtr_identifier else None,
        latitude=payload.latitude,
        longitude=payload.longitude,
        is_emergency=payload.is_emergency or (priority == 0),
        requires_human_verification=requires_verification,
        priority=priority,
        priority_reason=priority_reason,
        status="Submitted",
        sla_due_at=sla_due_at,
        sla_breached=False,
        ai_analysis=ai_analysis,
        ai_image_analysis=payload.ai_image_analysis,
        ai_audio_transcript=payload.ai_audio_transcript,
    )
    db.add(complaint)
    db.flush()

    # Duplicate check & master incident linkage (preserves complaint)
    evaluate_and_link_duplicate(db, complaint)

    # ML prediction (returns clearly labelled unavailable state if no trained model exists)
    ml_result = ml_predictor.predict_for_complaint(
        category=complaint.category,
        priority=complaint.priority,
        district=complaint.district,
        is_emergency=complaint.is_emergency,
        hour_of_day=now.hour,
    )
    complaint.ml_prediction_meta = ml_result
    if ml_result.get("available"):
        complaint.predicted_restoration_hours = ml_result.get("estimated_restoration_hours")
        complaint.sla_breach_risk = ml_result.get("sla_breach_risk")

    db.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            changed_by_id=current_user.id if current_user else None,
            changed_by_name=current_user.full_name if current_user else complaint.consumer_name,
            old_status=None,
            new_status="Submitted",
            note=(
                "Emergency Priority 0 complaint submitted — awaiting human safety verification."
                if complaint.priority == 0
                else "Complaint registered successfully."
            ),
        )
    )

    if current_user:
        create_notification(
            db=db,
            user_id=current_user.id,
            complaint_id=complaint.id,
            title=f"Complaint Registered: {complaint.reference_number}",
            message=f"Your {complaint.category} complaint has been registered with priority P{complaint.priority}.",
            severity="critical" if complaint.priority == 0 else "info",
        )

    notify_division_officials(
        db=db,
        division_id=complaint.division_id,
        complaint_id=complaint.id,
        title=(
            f"PRIORITY 0 EMERGENCY: {complaint.reference_number}"
            if complaint.priority == 0
            else f"New Grievance: {complaint.reference_number}"
        ),
        message=f"{complaint.category} reported in {complaint.district} ({complaint.location_text}).",
        severity="critical" if complaint.priority == 0 else ("warning" if complaint.priority == 1 else "info"),
    )

    db.commit()
    db.refresh(complaint)
    return complaint


def ensure_complaint_access(complaint: Complaint, user: User) -> None:
    if user.role == "admin":
        return
    if user.role == "citizen":
        if complaint.user_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your own complaints.",
            )
        return
    if user.role == "official":
        if user.division_id and complaint.division_id != user.division_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access complaints assigned to your division.",
            )


def update_complaint_status(
    db: Session,
    complaint: Complaint,
    new_status: str,
    actor: User,
    note: Optional[str] = None,
    rejection_reason: Optional[str] = None,
    human_safety_verified: bool = False,
) -> Complaint:
    if new_status not in COMPLAINT_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status '{new_status}'.")

    old_status = complaint.status
    if new_status != old_status and actor.role != "admin":
        allowed = VALID_TRANSITIONS.get(old_status, set())
        if new_status not in allowed:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot transition complaint from '{old_status}' to '{new_status}'.",
            )

    if new_status == "Rejected":
        if not rejection_reason or len(rejection_reason.strip()) < 5:
            raise HTTPException(
                status_code=400,
                detail="A documented rejection reason (minimum 5 characters) is required.",
            )
        if complaint.priority == 0 and not human_safety_verified:
            raise HTTPException(
                status_code=400,
                detail="Priority 0 safety emergencies require explicit human safety verification before rejection.",
            )
        complaint.rejection_reason = rejection_reason.strip()

    if new_status in ("Resolved", "Closed") and complaint.priority == 0 and complaint.requires_human_verification:
        if not human_safety_verified:
            raise HTTPException(
                status_code=400,
                detail="Priority 0 safety emergencies require confirmation of human safety verification before closing or resolving.",
            )
        complaint.requires_human_verification = False

    now = datetime.now(timezone.utc)
    complaint.status = new_status
    if new_status == "Resolved":
        complaint.resolved_at = now
        if complaint.sla_due_at:
            due = complaint.sla_due_at if complaint.sla_due_at.tzinfo else complaint.sla_due_at.replace(tzinfo=timezone.utc)
            complaint.sla_breached = now > due
    elif new_status == "Closed":
        complaint.closed_at = now

    if complaint.master_incident:
        complaint.master_incident.status = new_status

    db.add(
        ComplaintStatusHistory(
            complaint_id=complaint.id,
            changed_by_id=actor.id,
            changed_by_name=actor.full_name,
            old_status=old_status,
            new_status=new_status,
            note=note or (f"Rejection reason: {rejection_reason}" if rejection_reason else None),
        )
    )

    if complaint.user_id:
        create_notification(
            db=db,
            user_id=complaint.user_id,
            complaint_id=complaint.id,
            title=f"Status Updated: {complaint.reference_number}",
            message=f"Your complaint moved from {old_status} to {new_status}.",
            severity="warning" if new_status == "Rejected" else "info",
        )

    db.commit()
    db.refresh(complaint)
    return complaint
