from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.rate_limit import rate_limit_ai
from app.schemas.ai import (
    AnalyzeAudioResponse,
    AnalyzeComplaintRequest,
    AnalyzeComplaintResponse,
    AnalyzeImageResponse,
    ChatbotStatusResponse,
)
from app.services.gemini_service import gemini_service
from app.utils.files import validate_and_read_audio, validate_and_read_image

router = APIRouter(prefix="/ai", tags=["AI Intelligence (Gemini)"])


@router.get("/status", response_model=ChatbotStatusResponse)
def ai_status():
    return ChatbotStatusResponse(**gemini_service.get_status())


@router.post(
    "/analyze-complaint",
    response_model=AnalyzeComplaintResponse,
    dependencies=[Depends(rate_limit_ai)],
)
def analyze_complaint(payload: AnalyzeComplaintRequest):
    result = gemini_service.analyze_complaint(
        text=payload.text,
        language_hint=payload.language_hint,
        district=payload.district,
    )
    return AnalyzeComplaintResponse(**result)


@router.post(
    "/analyze-image",
    response_model=AnalyzeImageResponse,
    dependencies=[Depends(rate_limit_ai)],
)
def analyze_image(
    file: UploadFile = File(...),
    context_note: str = Form(""),
):
    image_bytes, mime_type, _ = validate_and_read_image(file)
    result = gemini_service.analyze_image(image_bytes, mime_type, context_note=context_note)
    return AnalyzeImageResponse(**result)


@router.post(
    "/analyze-audio",
    response_model=AnalyzeAudioResponse,
    dependencies=[Depends(rate_limit_ai)],
)
def analyze_audio(
    file: UploadFile = File(...),
    language_hint: str = Form("auto"),
):
    audio_bytes, mime_type, _ = validate_and_read_audio(file)
    result = gemini_service.analyze_audio(audio_bytes, mime_type, language_hint=language_hint)
    return AnalyzeAudioResponse(**result)
