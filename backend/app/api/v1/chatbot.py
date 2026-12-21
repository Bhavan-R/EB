from fastapi import APIRouter, Depends

from app.core.rate_limit import rate_limit_ai
from app.schemas.ai import (
    ChatbotMessageRequest,
    ChatbotMessageResponse,
    ChatbotStatusResponse,
)
from app.services.gemini_service import gemini_service

router = APIRouter(prefix="/chatbot", tags=["AI Assistant Chatbot"])


@router.get("/status", response_model=ChatbotStatusResponse)
def chatbot_status():
    return ChatbotStatusResponse(**gemini_service.get_status())


@router.post(
    "/message",
    response_model=ChatbotMessageResponse,
    dependencies=[Depends(rate_limit_ai)],
)
def send_chat_message(payload: ChatbotMessageRequest):
    history_dicts = [{"role": h.role, "content": h.content} for h in payload.history]
    result = gemini_service.chat_reply(
        message=payload.message,
        history=history_dicts,
        language=payload.language or "en",
    )
    return ChatbotMessageResponse(**result)
