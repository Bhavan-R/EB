"""Priority classification and SLA target computation.

Safety rule: Priority 0 (Immediate safety emergency) ALWAYS requires human verification.
AI output may elevate urgency but never silently dismiss an emergency report.
"""
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple

SLA_HOURS_BY_PRIORITY: Dict[int, int] = {
    0: 2,   # Immediate safety emergency response target
    1: 6,   # Critical infrastructure fault
    2: 18,  # High priority outage / equipment hazard
    3: 48,  # Standard service grievance
}

CATEGORY_BASE_PRIORITY: Dict[str, int] = {
    "Exposed live wire": 0,
    "Fallen tree on electrical lines": 1,
    "Broken electricity pole": 1,
    "Transformer failure": 1,
    "Power outage": 2,
    "Damaged electrical equipment": 2,
    "Voltage fluctuation": 3,
    "Other": 3,
}

EMERGENCY_TEXT_TOKENS = (
    "live wire",
    "exposed wire",
    "shock",
    "sparking",
    "fire",
    "burning",
    "snapped wire",
    "cable fell",
    "electrocution",
    "short circuit",
    "ଜୀବନ୍ତ ତାର",
    "ନିଆଁ",
    "ସର୍ଟ ସର୍କିଟ",
)


def compute_priority(
    category: str,
    description: str,
    is_emergency: bool,
    ai_analysis: Optional[dict] = None,
    ai_image_analysis: Optional[dict] = None,
) -> Tuple[int, str, bool]:
    """Return (priority_level, reason, requires_human_verification)."""
    reasons = []
    priority = CATEGORY_BASE_PRIORITY.get(category, 3)
    requires_verification = False

    if is_emergency:
        priority = 0
        requires_verification = True
        reasons.append("Citizen marked report as an emergency")

    low_desc = (description or "").lower()
    if any(tok in low_desc for tok in EMERGENCY_TEXT_TOKENS):
        priority = 0
        requires_verification = True
        reasons.append("Safety hazard keywords detected in description")

    if category == "Exposed live wire":
        priority = 0
        requires_verification = True
        reasons.append("Exposed wire category triggers Priority 0 safety protocol")
    elif category in ("Broken electricity pole", "Fallen tree on electrical lines"):
        requires_verification = True
        reasons.append(f"{category} requires field safety verification")

    if ai_analysis and isinstance(ai_analysis, dict):
        ai_p = ai_analysis.get("suggested_priority")
        if isinstance(ai_p, int) and 0 <= ai_p <= 3 and ai_p < priority:
            priority = ai_p
            reasons.append(f"AI text triage elevated priority to P{ai_p}")
        if ai_analysis.get("requires_human_verification"):
            requires_verification = True

    if ai_image_analysis and isinstance(ai_image_analysis, dict):
        img_p = ai_image_analysis.get("suggested_priority")
        if isinstance(img_p, int) and 0 <= img_p <= 3 and img_p < priority:
            priority = img_p
            reasons.append(f"AI image inspection elevated priority to P{img_p}")
        if ai_image_analysis.get("requires_human_verification"):
            requires_verification = True

    if priority == 0:
        requires_verification = True
        reasons.append("Mandatory human safety verification required")

    if not reasons:
        reasons.append(f"Default priority for category '{category}'")

    return priority, "; ".join(reasons), requires_verification


def compute_sla_due_at(priority: int, created_at: Optional[datetime] = None) -> datetime:
    base = created_at or datetime.now(timezone.utc)
    hours = SLA_HOURS_BY_PRIORITY.get(priority, 48)
    return base + timedelta(hours=hours)
