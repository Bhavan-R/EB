from typing import Optional

from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.user import User


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    severity: str = "info",
    complaint_id: Optional[int] = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        title=title[:200],
        message=message,
        severity=severity,
        is_read=False,
    )
    db.add(notif)
    return notif


def notify_division_officials(
    db: Session,
    division_id: Optional[int],
    title: str,
    message: str,
    severity: str = "info",
    complaint_id: Optional[int] = None,
) -> None:
    query = db.query(User).filter(User.is_active.is_(True))
    if division_id:
        targets = query.filter(
            ((User.role == "official") & (User.division_id == division_id)) | (User.role == "admin")
        ).all()
    else:
        targets = query.filter(User.role == "admin").all()

    for user in targets:
        create_notification(
            db=db,
            user_id=user.id,
            complaint_id=complaint_id,
            title=title,
            message=message,
            severity=severity,
        )
