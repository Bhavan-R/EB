import os
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

ALLOWED_AUDIO_TYPES = {
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/ogg": ".ogg",
    "audio/webm": ".webm",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".aac",
}


def get_upload_root() -> Path:
    root = Path(settings.UPLOAD_DIR)
    root.mkdir(parents=True, exist_ok=True)
    return root


def validate_and_read_image(file: UploadFile) -> Tuple[bytes, str, str]:
    mime = (file.content_type or "").lower().split(";")[0].strip()
    if mime not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image format '{mime}'. Allowed formats: JPEG, PNG, WebP.",
        )
    max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
    data = file.file.read(max_bytes + 1)
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded image file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum allowed size of {settings.MAX_IMAGE_SIZE_MB} MB.",
        )
    return data, mime, ALLOWED_IMAGE_TYPES[mime]


def validate_and_read_audio(file: UploadFile) -> Tuple[bytes, str, str]:
    mime = (file.content_type or "").lower().split(";")[0].strip()
    if mime not in ALLOWED_AUDIO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{mime}'. Allowed formats: MP3, WAV, OGG, WebM, M4A, AAC.",
        )
    max_bytes = settings.MAX_AUDIO_SIZE_MB * 1024 * 1024
    data = file.file.read(max_bytes + 1)
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded audio file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Audio exceeds maximum allowed size of {settings.MAX_AUDIO_SIZE_MB} MB.",
        )
    return data, mime, ALLOWED_AUDIO_TYPES[mime]


def save_uploaded_bytes(data: bytes, ext: str, subdir: str = "") -> Tuple[str, str]:
    root = get_upload_root()
    target_dir = (root / subdir).resolve() if subdir else root.resolve()
    if not str(target_dir).startswith(str(root.resolve())):
        raise HTTPException(status_code=400, detail="Invalid upload path.")
    target_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    full_path = target_dir / safe_name
    with open(full_path, "wb") as f:
        f.write(data)
    rel_url = f"/uploads/{os.path.join(subdir, safe_name).replace(os.sep, '/')}" if subdir else f"/uploads/{safe_name}"
    return safe_name, rel_url
