from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    complaint_id: Optional[int] = None
    title: str
    message: str
    severity: str
    is_read: bool
    created_at: datetime
