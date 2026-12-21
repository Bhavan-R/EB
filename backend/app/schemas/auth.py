import re
from datetime import datetime
from typing import Annotated, Optional
from pydantic import AfterValidator, BaseModel, ConfigDict, Field

_EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")


def _validate_email(value: str) -> str:
    cleaned = (value or "").strip().lower()
    if not _EMAIL_RE.match(cleaned) or len(cleaned) > 150:
        raise ValueError("Please enter a valid email address.")
    return cleaned


AppEmail = Annotated[str, AfterValidator(_validate_email)]


class DivisionBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    district: str


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: AppEmail
    phone: Optional[str] = Field(None, min_length=7, max_length=20)
    password: str = Field(..., min_length=8, max_length=128)
    consumer_number: Optional[str] = Field(None, max_length=64)
    district: Optional[str] = Field(None, max_length=100)


class UserLoginRequest(BaseModel):
    email: AppEmail
    password: str = Field(..., min_length=1)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=20)
    consumer_number: Optional[str] = Field(None, max_length=64)
    district: Optional[str] = Field(None, max_length=100)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    role: str
    consumer_number: Optional[str] = None
    district: Optional[str] = None
    division_id: Optional[int] = None
    division: Optional[DivisionBrief] = None
    is_active: bool
    is_demo_account: bool = False
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserOut
