"""Duplicate complaint detection & master incident grouping service.

Preserves EVERY individual consumer report; never deletes suspected duplicates.
Instead links related reports to a shared MasterIncident and records whether a
link is `suspected_duplicate` or `confirmed_duplicate` (set after official review).
"""
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.complaint import Complaint
from app.models.master_incident import MasterIncident
from app.services.gis_service import find_nearby_complaints

STOP_WORDS = {
    "the", "and", "for", "from", "near", "with", "that", "this", "have", "been",
    "there", "here", "our", "are", "was", "were", "has", "not", "since", "area",
}


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-zA-Z0-9]{3,}", (text or "").lower())
    return {w for w in words if w not in STOP_WORDS}


def text_similarity(a: str, b: str) -> float:
    ta = _tokenize(a)
    tb = _tokenize(b)
    if not ta or not tb:
        return 0.0
    intersection = len(ta & tb)
    union = len(ta | tb)
    return intersection / union if union else 0.0


def evaluate_and_link_duplicate(
    db: Session,
    complaint: Complaint,
) -> Tuple[str, Optional[float], Optional[MasterIncident]]:
    """Score candidate duplicates and group into a MasterIncident if threshold met.

    Returns (duplicate_status, duplicate_score, master_incident).
    """
    since_dt = datetime.now(timezone.utc) - timedelta(hours=settings.DUPLICATE_TIME_WINDOW_HOURS)
    best_match: Optional[Complaint] = None
    best_score = 0.0

    # Candidate pool 1: Same DTR identifier within time window
    candidates: list[Tuple[Complaint, Optional[float]]] = []
    seen_ids: set[int] = set()

    if complaint.dtr_identifier:
        dtr_matches = (
            db.query(Complaint)
            .filter(
                Complaint.id != complaint.id,
                Complaint.dtr_identifier == complaint.dtr_identifier,
                Complaint.created_at >= since_dt,
            )
            .all()
        )
        for m in dtr_matches:
            candidates.append((m, None))
            seen_ids.add(m.id)

    # Candidate pool 2: Nearby complaints within spatial radius
    if complaint.latitude is not None and complaint.longitude is not None:
        nearby = find_nearby_complaints(
            db=db,
            latitude=complaint.latitude,
            longitude=complaint.longitude,
            radius_meters=settings.DUPLICATE_RADIUS_METERS,
            since_dt=since_dt,
            exclude_complaint_id=complaint.id,
        )
        for m, dist_m in nearby:
            if m.id not in seen_ids:
                candidates.append((m, dist_m))
                seen_ids.add(m.id)

    for cand, dist_m in candidates:
        score = 0.0
        if cand.category == complaint.category:
            score += 0.35
        if complaint.dtr_identifier and cand.dtr_identifier and complaint.dtr_identifier == cand.dtr_identifier:
            score += 0.40
        if dist_m is not None:
            proximity = max(0.0, 1.0 - (dist_m / max(settings.DUPLICATE_RADIUS_METERS, 1.0)))
            score += 0.30 * proximity
        sim = text_similarity(complaint.description, cand.description)
        score += 0.30 * sim
        score = min(1.0, round(score, 3))

        if score > best_score:
            best_score = score
            best_match = cand

    if best_match is None or best_score < settings.DUPLICATE_SIMILARITY_THRESHOLD:
        return "unique", None, None

    # Link to existing MasterIncident or create one grouping both reports
    incident = best_match.master_incident
    if incident is None:
        incident = MasterIncident(
            incident_code=f"INC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
            title=f"{complaint.category} cluster — {complaint.district}",
            category=complaint.category,
            district=complaint.district,
            division_id=complaint.division_id or best_match.division_id,
            dtr_identifier=complaint.dtr_identifier or best_match.dtr_identifier,
            center_latitude=best_match.latitude or complaint.latitude,
            center_longitude=best_match.longitude or complaint.longitude,
            priority=min(best_match.priority, complaint.priority),
            status="Open",
            complaint_count=2,
            summary=f"Auto-grouped suspected duplicate reports starting with {best_match.reference_number}.",
        )
        db.add(incident)
        db.flush()
        best_match.master_incident_id = incident.id
    else:
        incident.complaint_count = (incident.complaint_count or 1) + 1
        incident.priority = min(incident.priority, complaint.priority)

    complaint.master_incident_id = incident.id
    complaint.duplicate_status = "suspected_duplicate"
    complaint.duplicate_score = best_score
    return "suspected_duplicate", best_score, incident
