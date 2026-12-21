from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import require_roles
from app.core.security import hash_password
from app.database.connection import get_db
from app.models.app_setting import AppSetting
from app.models.division import ElectricityDivision
from app.models.user import User
from app.schemas.admin import (
    AdminUserCreateOfficial,
    AdminUserUpdate,
    AppSettingUpdate,
    DivisionCreate,
    DivisionUpdate,
)
from app.schemas.auth import UserOut
from app.schemas.complaint import DivisionOut

router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/users", response_model=List[UserOut])
def list_users(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    users = db.query(User).options(joinedload(User.division)).order_by(User.created_at.desc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: AdminUserCreateOfficial,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email is already registered.")
    if payload.division_id and not db.query(ElectricityDivision).filter_by(id=payload.division_id).first():
        raise HTTPException(status_code=404, detail="Division not found.")

    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role=payload.role,
        district=payload.district,
        division_id=payload.division_id,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: AdminUserUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.role is not None:
        if user.id == current_user.id and payload.role != "admin":
            raise HTTPException(status_code=400, detail="Administrators cannot revoke their own admin role.")
        user.role = payload.role
    if payload.division_id is not None:
        user.division_id = payload.division_id or None
    if payload.district is not None:
        user.district = payload.district
    if payload.is_active is not None:
        if user.id == current_user.id and not payload.is_active:
            raise HTTPException(status_code=400, detail="Administrators cannot deactivate their own account.")
        user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/divisions", response_model=List[DivisionOut])
def list_divisions(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    items = db.query(ElectricityDivision).order_by(ElectricityDivision.district.asc()).all()
    return [DivisionOut.model_validate(d) for d in items]


@router.post("/divisions", response_model=DivisionOut, status_code=status.HTTP_201_CREATED)
def create_division(
    payload: DivisionCreate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    code = payload.code.strip().upper()
    if db.query(ElectricityDivision).filter_by(code=code).first():
        raise HTTPException(status_code=409, detail="Division code already exists.")
    div = ElectricityDivision(**payload.model_dump(exclude={"code"}), code=code)
    db.add(div)
    db.commit()
    db.refresh(div)
    return DivisionOut.model_validate(div)


@router.patch("/divisions/{division_id}", response_model=DivisionOut)
def update_division(
    division_id: int,
    payload: DivisionUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    div = db.query(ElectricityDivision).filter_by(id=division_id).first()
    if not div:
        raise HTTPException(status_code=404, detail="Division not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(div, field, value)
    db.commit()
    db.refresh(div)
    return DivisionOut.model_validate(div)


@router.get("/settings")
def list_settings(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    rows = db.query(AppSetting).order_by(AppSetting.key.asc()).all()
    return [
        {"key": r.key, "value": r.value, "description": r.description, "updated_at": r.updated_at}
        for r in rows
    ]


@router.put("/settings/{key}")
def upsert_setting(
    key: str,
    payload: AppSettingUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    clean_key = key.strip().lower()[:100]
    row = db.query(AppSetting).filter_by(key=clean_key).first()
    if not row:
        row = AppSetting(key=clean_key, value=payload.value.strip(), description=payload.description)
        db.add(row)
    else:
        row.value = payload.value.strip()
        if payload.description is not None:
            row.description = payload.description
    db.commit()
    db.refresh(row)
    return {"key": row.key, "value": row.value, "description": row.description, "updated_at": row.updated_at}
