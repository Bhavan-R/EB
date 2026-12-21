import math
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import get_current_user, require_roles
from app.database.connection import get_db
from app.models.attachment import ComplaintAttachment
from app.models.complaint import COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, Complaint
from app.models.division import ElectricityDivision
from app.models.remark import OfficialRemark
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.complaint import (
    AttachmentOut,
    ComplaintAssignRequest,
    ComplaintCreate,
    ComplaintDetailOut,
    ComplaintDuplicateReview,
    ComplaintRemarkCreate,
    ComplaintStatusUpdate,
    ComplaintSummaryOut,
    RemarkOut,
)
from app.services.complaint_service import (
    create_complaint,
    ensure_complaint_access,
    update_complaint_status,
)
from app.services.gemini_service import gemini_service
from app.services.notification_service import create_notification
from app.utils.files import (
    save_uploaded_bytes,
    validate_and_read_audio,
    validate_and_read_image,
)

router = APIRouter(prefix="/complaints", tags=["Complaints"])


def _load_complaint_query(db: Session):
    return db.query(Complaint).options(
        joinedload(Complaint.division),
        joinedload(Complaint.assigned_official),
        joinedload(Complaint.master_incident),
    )


@router.get("/meta/options")
def get_complaint_options(db: Session = Depends(get_db)):
    divisions = (
        db.query(ElectricityDivision)
        .filter(ElectricityDivision.is_active.is_(True))
        .order_by(ElectricityDivision.district.asc(), ElectricityDivision.name.asc())
        .all()
    )
    districts = sorted({d.district for d in divisions})
    return {
        "categories": list(COMPLAINT_CATEGORIES),
        "statuses": list(COMPLAINT_STATUSES),
        "districts": districts,
        "divisions": [
            {
                "id": d.id,
                "code": d.code,
                "name": d.name,
                "district": d.district,
                "is_sample_location": d.is_sample_location,
            }
            for d in divisions
        ],
    }


@router.get("/track/{reference_number}")
def track_by_reference(reference_number: str, db: Session = Depends(get_db)):
    """Public-safe status lookup by reference number (no private phone/email exposed)."""
    ref = reference_number.strip().upper()
    complaint = (
        db.query(Complaint)
        .options(joinedload(Complaint.division), joinedload(Complaint.status_history))
        .filter(Complaint.reference_number == ref)
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail="No complaint found with that reference number.")
    return {
        "reference_number": complaint.reference_number,
        "category": complaint.category,
        "district": complaint.district,
        "division_name": complaint.division.name if complaint.division else None,
        "priority": complaint.priority,
        "status": complaint.status,
        "sla_due_at": complaint.sla_due_at,
        "sla_breached": complaint.sla_breached,
        "requires_human_verification": complaint.requires_human_verification,
        "is_sample_data": complaint.is_sample_data,
        "created_at": complaint.created_at,
        "updated_at": complaint.updated_at,
        "timeline": [
            {
                "new_status": h.new_status,
                "old_status": h.old_status,
                "note": h.note,
                "created_at": h.created_at,
            }
            for h in complaint.status_history
        ],
    }


@router.post("", response_model=ComplaintDetailOut, status_code=status.HTTP_201_CREATED)
def submit_complaint(
    payload: ComplaintCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = create_complaint(db, payload, current_user)
    return _build_detail_response(db, complaint, current_user)


@router.get("", response_model=PaginatedResponse[ComplaintSummaryOut])
def list_complaints(
    search: Optional[str] = Query(None, max_length=120),
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    priority: Optional[int] = Query(None, ge=0, le=3),
    district: Optional[str] = Query(None),
    division_id: Optional[int] = Query(None),
    duplicate_only: bool = Query(False),
    sort_by: str = Query("created_at", pattern="^(created_at|priority|sla_due_at|status|reference_number)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _load_complaint_query(db)

    # Role-based scoping enforced on the backend
    if current_user.role == "citizen":
        query = query.filter(Complaint.user_id == current_user.id)
    elif current_user.role == "official" and current_user.division_id:
        query = query.filter(Complaint.division_id == current_user.division_id)
    elif division_id:
        query = query.filter(Complaint.division_id == division_id)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.reference_number.ilike(term),
                Complaint.consumer_name.ilike(term),
                Complaint.location_text.ilike(term),
                Complaint.category.ilike(term),
                Complaint.district.ilike(term),
                Complaint.description.ilike(term),
            )
        )
    if status_filter:
        query = query.filter(Complaint.status == status_filter)
    if category:
        query = query.filter(Complaint.category == category)
    if priority is not None:
        query = query.filter(Complaint.priority == priority)
    if district:
        query = query.filter(Complaint.district.ilike(district))
    if duplicate_only:
        query = query.filter(Complaint.duplicate_status != "unique")

    total = query.count()
    sort_col = getattr(Complaint, sort_by, Complaint.created_at)
    order_fn = asc if sort_order == "asc" else desc
    items = (
        query.order_by(order_fn(sort_col), desc(Complaint.id))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PaginatedResponse[ComplaintSummaryOut](
        items=[ComplaintSummaryOut.model_validate(c) for c in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)) if total else 1,
    )


def _build_detail_response(db: Session, complaint: Complaint, user: User) -> ComplaintDetailOut:
    linked = []
    if complaint.master_incident_id:
        others = (
            _load_complaint_query(db)
            .filter(
                Complaint.master_incident_id == complaint.master_incident_id,
                Complaint.id != complaint.id,
            )
            .all()
        )
        # Citizens only see anonymized/own linked references count safely
        if user.role in ("official", "admin"):
            linked = [ComplaintSummaryOut.model_validate(o) for o in others]

    remarks = [
        r for r in complaint.remarks
        if (user.role in ("official", "admin") or not r.is_internal)
    ]
    data = ComplaintDetailOut.model_validate(complaint)
    data.remarks = [RemarkOut.model_validate(r) for r in remarks]
    data.linked_complaints = linked
    return data


@router.get("/{complaint_id}", response_model=ComplaintDetailOut)
def get_complaint(
    complaint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = (
        _load_complaint_query(db)
        .options(
            joinedload(Complaint.attachments),
            joinedload(Complaint.status_history),
            joinedload(Complaint.remarks),
        )
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    ensure_complaint_access(complaint, current_user)
    return _build_detail_response(db, complaint, current_user)


@router.post("/{complaint_id}/attachments", response_model=AttachmentOut, status_code=status.HTTP_201_CREATED)
def upload_complaint_attachment(
    complaint_id: int,
    file_type: str = Query(..., pattern="^(image|audio)$"),
    analyze: bool = Query(True),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    ensure_complaint_access(complaint, current_user)

    if file_type == "image":
        raw_bytes, mime_type, ext = validate_and_read_image(file)
        ai_meta = gemini_service.analyze_image(raw_bytes, mime_type, complaint.description) if analyze else None
        if ai_meta:
            complaint.ai_image_analysis = ai_meta
            if ai_meta.get("requires_human_verification"):
                complaint.requires_human_verification = True
    else:
        raw_bytes, mime_type, ext = validate_and_read_audio(file)
        ai_meta = gemini_service.analyze_audio(raw_bytes, mime_type, complaint.original_language or "auto") if analyze else None
        if ai_meta and ai_meta.get("transcript"):
            complaint.ai_audio_transcript = ai_meta["transcript"]

    safe_name, rel_url = save_uploaded_bytes(raw_bytes, ext, subdir=file_type)
    attachment = ComplaintAttachment(
        complaint_id=complaint.id,
        file_type=file_type,
        original_filename=(file.filename or safe_name)[:255],
        stored_filename=safe_name,
        file_path=rel_url,
        mime_type=mime_type,
        file_size_bytes=len(raw_bytes),
        ai_metadata=ai_meta,
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return AttachmentOut.model_validate(attachment)


@router.patch("/{complaint_id}/status", response_model=ComplaintDetailOut)
def patch_status(
    complaint_id: int,
    payload: ComplaintStatusUpdate,
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    complaint = _load_complaint_query(db).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    ensure_complaint_access(complaint, current_user)
    updated = update_complaint_status(
        db=db,
        complaint=complaint,
        new_status=payload.status,
        actor=current_user,
        note=payload.note,
        rejection_reason=payload.rejection_reason,
        human_safety_verified=payload.human_safety_verified,
    )
    return _build_detail_response(db, updated, current_user)


@router.post("/{complaint_id}/assign", response_model=ComplaintDetailOut)
def assign_complaint(
    complaint_id: int,
    payload: ComplaintAssignRequest,
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    complaint = _load_complaint_query(db).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    ensure_complaint_access(complaint, current_user)

    changes = []
    if payload.division_id is not None:
        if current_user.role != "admin" and current_user.division_id and payload.division_id != current_user.division_id:
            raise HTTPException(status_code=403, detail="Only administrators can reassign complaints to another division.")
        div = db.query(ElectricityDivision).filter(ElectricityDivision.id == payload.division_id).first()
        if not div:
            raise HTTPException(status_code=404, detail="Target division not found.")
        complaint.division_id = div.id
        changes.append(f"division -> {div.name}")

    if payload.assigned_official_id is not None:
        off = db.query(User).filter(User.id == payload.assigned_official_id, User.role.in_(["official", "admin"])).first()
        if not off:
            raise HTTPException(status_code=404, detail="Assigned official not found.")
        complaint.assigned_official_id = off.id
        changes.append(f"official -> {off.full_name}")
        create_notification(
            db=db,
            user_id=off.id,
            complaint_id=complaint.id,
            title=f"Complaint Assigned: {complaint.reference_number}",
            message=f"You have been assigned {complaint.category} ({complaint.location_text}).",
            severity="critical" if complaint.priority == 0 else "info",
        )

    if payload.priority is not None:
        if complaint.priority == 0 and payload.priority > 0 and current_user.role != "admin":
            raise HTTPException(
                status_code=403,
                detail="Only an administrator can lower a Priority 0 safety emergency after verification.",
            )
        complaint.priority = payload.priority
        changes.append(f"priority -> P{payload.priority}")

    if complaint.status in ("Submitted", "Under Review"):
        old_status = complaint.status
        complaint.status = "Assigned"
        from app.models.status_history import ComplaintStatusHistory
        db.add(
            ComplaintStatusHistory(
                complaint_id=complaint.id,
                changed_by_id=current_user.id,
                changed_by_name=current_user.full_name,
                old_status=old_status,
                new_status="Assigned",
                note=payload.note or ("; ".join(changes) if changes else "Assigned to field team."),
            )
        )

    db.commit()
    db.refresh(complaint)
    return _build_detail_response(db, complaint, current_user)


@router.post("/{complaint_id}/remarks", response_model=RemarkOut, status_code=status.HTTP_201_CREATED)
def add_remark(
    complaint_id: int,
    payload: ComplaintRemarkCreate,
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    ensure_complaint_access(complaint, current_user)

    remark = OfficialRemark(
        complaint_id=complaint.id,
        author_id=current_user.id,
        author_name=current_user.full_name,
        author_role=current_user.role,
        remark=payload.remark.strip(),
        is_internal=payload.is_internal,
    )
    db.add(remark)
    if not payload.is_internal and complaint.user_id:
        create_notification(
            db=db,
            user_id=complaint.user_id,
            complaint_id=complaint.id,
            title=f"New Remark on {complaint.reference_number}",
            message=payload.remark.strip()[:200],
            severity="info",
        )
    db.commit()
    db.refresh(remark)
    return RemarkOut.model_validate(remark)


@router.patch("/{complaint_id}/duplicate", response_model=ComplaintDetailOut)
def review_duplicate_status(
    complaint_id: int,
    payload: ComplaintDuplicateReview,
    current_user: User = Depends(require_roles(["official", "admin"])),
    db: Session = Depends(get_db),
):
    complaint = _load_complaint_query(db).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    ensure_complaint_access(complaint, current_user)

    complaint.duplicate_status = payload.duplicate_status
    remark_text = f"Duplicate review set to '{payload.duplicate_status}'."
    if payload.note:
        remark_text += f" Note: {payload.note.strip()}"
    db.add(
        OfficialRemark(
            complaint_id=complaint.id,
            author_id=current_user.id,
            author_name=current_user.full_name,
            author_role=current_user.role,
            remark=remark_text,
            is_internal=True,
        )
    )
    db.commit()
    db.refresh(complaint)
    return _build_detail_response(db, complaint, current_user)
