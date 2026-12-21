"""Google Gemini AI integration using the official Google Gen AI Python SDK (`google-genai`).

All calls stay strictly on the backend. GEMINI_API_KEY is never sent to clients.
When the key is missing or an API call fails, services return clearly labeled
unavailable/fallback responses without fabricating AI confidence scores.
"""
from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Optional

from app.core.config import settings
from app.models.complaint import COMPLAINT_CATEGORIES

logger = logging.getLogger(__name__)

SAFETY_KEYWORDS = (
    "live wire",
    "exposed wire",
    "electric shock",
    "electrocution",
    "spark",
    "sparks",
    "fire",
    "burning",
    "short circuit",
    "snapped wire",
    "fallen wire",
    "cable on road",
    "ଜୀବନ୍ତ ତାର",
    "ସର୍ଟ ସର୍କିଟ",
    "ନିଆଁ",
    "ବିଦ୍ୟୁତ୍ ଆଘାତ",
)

CHATBOT_SYSTEM_PROMPT = """You are the BidyutVaani AI Assistant, a helpful, concise, and professional electricity consumer grievance support assistant.

Your scope:
1. Helping citizens register electricity complaints (text, photo, or voice in Odia/English and other supported languages).
2. Explaining how to track complaints and what complaint statuses mean (Submitted -> Under Review -> Assigned -> In Progress -> Resolved -> Closed, or Rejected with reason).
3. Explaining electricity safety guidance (keep safe distance from fallen/exposed wires, do NOT touch poles or water near damaged lines, turn off main breaker if safe, call emergency helpline 1912 or local emergency services).
4. Explaining emergency Priority 0 reporting procedures (always requires human field verification; never assume a wire is dead from a photo).
5. Guiding users on BidyutVaani platform features.

Strict safety and honesty rules:
- Never claim that a photograph proves a wire is live or de-energized. Always advise treating downed wires as dangerous until verified by qualified line staff.
- Never claim to have submitted, modified, or closed a complaint yourself — direct the user to the appropriate page.
- Never invent live outage schedules, repair ETAs, or real utility statistics.
- Keep responses clear, calm, structured, and reasonably brief. Respond in Odia if the user writes in Odia, otherwise English (or match the user's language)."""


class GeminiService:
    """Wrapper around the official `google-genai` SDK."""

    def __init__(self) -> None:
        self._client = None

    @property
    def is_configured(self) -> bool:
        return settings.gemini_configured

    def _get_client(self):
        if not self.is_configured:
            return None
        if self._client is None:
            from google import genai
            self._client = genai.Client(api_key=settings.GEMINI_API_KEY)
        return self._client

    @staticmethod
    def _extract_json(text: str) -> Optional[Dict[str, Any]]:
        if not text:
            return None
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
            if match:
                try:
                    return json.loads(match.group(0))
                except json.JSONDecodeError:
                    return None
        return None

    @staticmethod
    def _normalize_category(value: Optional[str]) -> str:
        if not value:
            return "Other"
        low = value.strip().lower()
        for cat in COMPLAINT_CATEGORIES:
            if cat.lower() == low:
                return cat
        if "wire" in low or "cable" in low:
            return "Exposed live wire"
        if "transformer" in low or "dtr" in low:
            return "Transformer failure"
        if "pole" in low:
            return "Broken electricity pole"
        if "tree" in low or "branch" in low:
            return "Fallen tree on electrical lines"
        if "voltage" in low or "fluctuat" in low or "dim" in low:
            return "Voltage fluctuation"
        if "outage" in low or "no power" in low or "blackout" in low or "cut" in low:
            return "Power outage"
        if "equipment" in low or "meter" in low or "pillar" in low or "box" in low:
            return "Damaged electrical equipment"
        return "Other"

    @staticmethod
    def _detect_safety_keywords(text: str) -> List[str]:
        low = (text or "").lower()
        return [kw for kw in SAFETY_KEYWORDS if kw in low]

    def get_status(self) -> Dict[str, Any]:
        if not self.is_configured:
            return {
                "available": False,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "message": "GEMINI_API_KEY is not configured in backend/.env. Fallback guidance is active.",
            }
        try:
            self._get_client()
            return {
                "available": True,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "message": "Gemini API client is configured on the backend.",
            }
        except Exception as exc:
            logger.warning("Gemini SDK initialization check failed: %s", exc)
            return {
                "available": False,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "message": "google-genai SDK could not be initialized. Check backend installation and API key.",
            }

    def analyze_complaint(
        self,
        text: str,
        language_hint: Optional[str] = None,
        district: Optional[str] = None,
    ) -> Dict[str, Any]:
        hits = self._detect_safety_keywords(text)
        client = self._get_client()

        if client is not None:
            try:
                from google.genai import types

                prompt = f"""Analyze this electricity consumer grievance (may be in Odia, English, Hindi, or another language).
Return strictly a JSON object with these keys:
- "detected_language": ISO code or language name (e.g., "or", "en", "hi")
- "translated_summary": concise English summary of the issue
- "category": one of {list(COMPLAINT_CATEGORIES)}
- "fault_description": clear structured technical fault description in English
- "location_references": array of landmarks, road names, wards, or areas mentioned
- "severity": one of ["emergency", "critical", "high", "normal"]
- "suggested_priority": integer 0 (immediate safety emergency), 1 (critical), 2 (high), or 3 (normal)
- "emergency_indicators": array of any safety hazard clues present
- "requires_human_verification": boolean (true if any safety hazard or uncertainty)
- "suggested_department": e.g., "Emergency Line Safety Team", "Transformer Maintenance", "Distribution Operations", "Power Quality Team"
- "confidence_note": brief honest statement noting uncertainty if text is vague

Language hint: {language_hint or "auto"}
District context: {district or "unspecified"}
Complaint text:
\"\"\"{text}\"\"\""""

                resp = client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.1,
                    ),
                )
                data = self._extract_json(resp.text or "")
                if data:
                    suggested_priority = int(data.get("suggested_priority", 3))
                    suggested_priority = max(0, min(3, suggested_priority))
                    emergency_indicators = list(set((data.get("emergency_indicators") or []) + hits))
                    if hits and suggested_priority > 0:
                        suggested_priority = 0
                    return {
                        "available": True,
                        "provider": "google-gemini",
                        "model": settings.GEMINI_MODEL,
                        "category": self._normalize_category(data.get("category")),
                        "fault_description": str(data.get("fault_description") or text[:300]),
                        "translated_summary": data.get("translated_summary"),
                        "detected_language": data.get("detected_language") or language_hint or "auto",
                        "location_references": list(data.get("location_references") or [])[:10],
                        "severity": "emergency" if suggested_priority == 0 else str(data.get("severity") or "normal"),
                        "suggested_priority": suggested_priority,
                        "emergency_indicators": emergency_indicators,
                        "requires_human_verification": bool(data.get("requires_human_verification") or suggested_priority <= 1 or hits),
                        "suggested_department": str(data.get("suggested_department") or "Distribution Operations"),
                        "confidence_note": str(data.get("confidence_note") or "AI-assisted interpretation; verify before dispatch."),
                        "raw_warning": None,
                    }
            except Exception as exc:
                logger.warning("Gemini analyze_complaint failed: %s", exc)
                warning = f"Gemini API unavailable ({type(exc).__name__}); rule-based safety triage applied."
        else:
            warning = "GEMINI_API_KEY is not configured; rule-based safety triage applied."

        # Safe, transparent fallback without fabricating AI analysis
        suggested_category = self._normalize_category(text)
        priority = 0 if hits else (1 if suggested_category in ("Transformer failure", "Broken electricity pole", "Exposed live wire") else 3)
        return {
            "available": False,
            "provider": "fallback-rules",
            "model": None,
            "category": suggested_category,
            "fault_description": text[:400],
            "translated_summary": None,
            "detected_language": language_hint or "unknown",
            "location_references": [],
            "severity": "emergency" if priority == 0 else ("critical" if priority == 1 else "normal"),
            "suggested_priority": priority,
            "emergency_indicators": hits,
            "requires_human_verification": bool(priority <= 1),
            "suggested_department": "Emergency Line Safety Team" if priority == 0 else "Distribution Operations",
            "confidence_note": "Fallback keyword screening only (Gemini API unavailable). Please verify category and location manually.",
            "raw_warning": warning,
        }

    def analyze_image(self, image_bytes: bytes, mime_type: str, context_note: str = "") -> Dict[str, Any]:
        disclaimer = (
            "Visual analysis cannot prove whether a conductor or wire is energized. "
            "Treat any downed, damaged, or exposed wiring as potentially live until verified by qualified utility personnel."
        )
        client = self._get_client()
        if client is None:
            return {
                "available": False,
                "provider": "google-gemini",
                "model": None,
                "detected_issue": "Automated image analysis unavailable",
                "suggested_category": "Other",
                "description": "Configure GEMINI_API_KEY in backend/.env to enable Gemini multimodal infrastructure fault detection.",
                "confidence_or_uncertainty": "Unavailable — not analyzed by AI.",
                "severity": "unknown",
                "suggested_priority": 2,
                "requires_human_verification": True,
                "recommended_action": "Submit the photograph with a written description so a division official can review it directly.",
                "safety_disclaimer": disclaimer,
                "raw_warning": "GEMINI_API_KEY is not configured.",
            }

        try:
            from google.genai import types

            prompt = f"""Inspect this photograph submitted to an electricity consumer grievance platform.
Identify ONLY visible electrical infrastructure issues such as: damaged poles, fallen trees on lines, damaged transformers, hanging/exposed wires, damaged meter/pillar boxes, scorching, or other visible issues.
IMPORTANT: NEVER claim that an image proves a wire is energized/live or safe/de-energized. Always mark hazardous-looking cases as requiring human verification.

Return strictly a JSON object with keys:
- "detected_issue": short label (e.g., "Hanging overhead conductor", "Leaning concrete pole", "No clear electrical fault visible")
- "suggested_category": one of {list(COMPLAINT_CATEGORIES)}
- "description": objective description of what is visible
- "confidence_or_uncertainty": honest note on visibility, blur, lighting, or uncertainty
- "severity": one of ["emergency", "critical", "high", "normal", "uncertain"]
- "suggested_priority": integer 0, 1, 2, or 3
- "requires_human_verification": boolean (always true for safety hazards or uncertainty)
- "recommended_action": safe recommended action for utility team / citizen

Additional citizen note: {context_note or "none"}"""

            resp = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=[
                    types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                    prompt,
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            data = self._extract_json(resp.text or "")
            if not data:
                raise ValueError("Gemini returned non-JSON response for image analysis.")

            priority = max(0, min(3, int(data.get("suggested_priority", 2))))
            return {
                "available": True,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "detected_issue": str(data.get("detected_issue") or "Electrical infrastructure observation"),
                "suggested_category": self._normalize_category(data.get("suggested_category")),
                "description": str(data.get("description") or "No detailed observation returned."),
                "confidence_or_uncertainty": str(data.get("confidence_or_uncertainty") or "AI estimate; verify on site."),
                "severity": str(data.get("severity") or "uncertain"),
                "suggested_priority": priority,
                "requires_human_verification": True if priority <= 1 else bool(data.get("requires_human_verification", True)),
                "recommended_action": str(data.get("recommended_action") or "Assign a qualified technician for field verification."),
                "safety_disclaimer": disclaimer,
                "raw_warning": None,
            }
        except Exception as exc:
            logger.warning("Gemini analyze_image failed: %s", exc)
            return {
                "available": False,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "detected_issue": "Image analysis failed",
                "suggested_category": "Other",
                "description": "The image was received, but automated Gemini analysis could not be completed at this time.",
                "confidence_or_uncertainty": "Unavailable due to AI service error.",
                "severity": "unknown",
                "suggested_priority": 2,
                "requires_human_verification": True,
                "recommended_action": "Please select the complaint category manually and submit for official review.",
                "safety_disclaimer": disclaimer,
                "raw_warning": f"Gemini API error ({type(exc).__name__}).",
            }

    def analyze_audio(self, audio_bytes: bytes, mime_type: str, language_hint: str = "auto") -> Dict[str, Any]:
        client = self._get_client()
        if client is None:
            return {
                "available": False,
                "provider": "google-gemini",
                "model": None,
                "transcript": "",
                "detected_language": language_hint,
                "translated_summary": None,
                "suggested_category": None,
                "severity": None,
                "suggested_priority": None,
                "location_references": [],
                "confidence_note": "GEMINI_API_KEY is not configured. Audio transcription requires the Gemini API.",
                "raw_warning": "GEMINI_API_KEY is not configured.",
            }

        try:
            from google.genai import types

            prompt = f"""Transcribe this citizen voice complaint about an electricity issue.
It may be spoken in Odia, English, Hindi, or another Indian language.
Then extract structured grievance details for the citizen to review before submission.

Return strictly a JSON object with keys:
- "transcript": verbatim transcription in the spoken language
- "detected_language": language code or name (e.g., "or", "en", "hi")
- "translated_summary": concise English summary of the complaint
- "suggested_category": one of {list(COMPLAINT_CATEGORIES)}
- "severity": one of ["emergency", "critical", "high", "normal"]
- "suggested_priority": integer 0, 1, 2, or 3
- "location_references": array of mentioned areas, roads, or landmarks
- "confidence_note": brief note on audio clarity or uncertain words

Language hint: {language_hint}"""

            resp = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=[
                    types.Part.from_bytes(data=audio_bytes, mime_type=mime_type),
                    prompt,
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            data = self._extract_json(resp.text or "")
            if not data:
                raise ValueError("Gemini returned non-JSON response for audio analysis.")

            transcript = str(data.get("transcript") or "")
            hits = self._detect_safety_keywords(transcript + " " + str(data.get("translated_summary") or ""))
            priority = max(0, min(3, int(data.get("suggested_priority", 3))))
            if hits:
                priority = 0

            return {
                "available": True,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "transcript": transcript,
                "detected_language": str(data.get("detected_language") or language_hint),
                "translated_summary": data.get("translated_summary"),
                "suggested_category": self._normalize_category(data.get("suggested_category")),
                "severity": "emergency" if priority == 0 else str(data.get("severity") or "normal"),
                "suggested_priority": priority,
                "location_references": list(data.get("location_references") or [])[:10],
                "confidence_note": str(data.get("confidence_note") or "Please review and edit the transcription before submitting."),
                "raw_warning": None,
            }
        except Exception as exc:
            logger.warning("Gemini analyze_audio failed: %s", exc)
            return {
                "available": False,
                "provider": "google-gemini",
                "model": settings.GEMINI_MODEL,
                "transcript": "",
                "detected_language": language_hint,
                "translated_summary": None,
                "suggested_category": None,
                "severity": None,
                "suggested_priority": None,
                "location_references": [],
                "confidence_note": "Audio analysis failed; please enter the complaint description manually.",
                "raw_warning": f"Gemini API error ({type(exc).__name__}).",
            }

    def chat_reply(
        self,
        message: str,
        history: List[Dict[str, str]] | None = None,
        language: str = "en",
    ) -> Dict[str, Any]:
        safety_hits = self._detect_safety_keywords(message)
        safety_alert = bool(safety_hits)
        client = self._get_client()

        if client is not None:
            try:
                from google.genai import types

                contents = []
                for item in (history or [])[-12:]:
                    role = "user" if item.get("role") == "user" else "model"
                    contents.append(
                        types.Content(
                            role=role,
                            parts=[types.Part.from_text(text=item.get("content", ""))],
                        )
                    )
                contents.append(
                    types.Content(
                        role="user",
                        parts=[types.Part.from_text(text=message)],
                    )
                )

                resp = client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=CHATBOT_SYSTEM_PROMPT,
                        temperature=0.35,
                        max_output_tokens=600,
                    ),
                )
                reply_text = (resp.text or "").strip()
                if reply_text:
                    actions = ["Report Complaint", "Track Complaint"]
                    if safety_alert:
                        actions = ["Report Emergency (Priority 0)", "Safety Checklist"]
                    return {
                        "reply": reply_text,
                        "available": True,
                        "provider": "google-gemini",
                        "model": settings.GEMINI_MODEL,
                        "safety_alert": safety_alert,
                        "suggested_actions": actions,
                    }
            except Exception as exc:
                logger.warning("Gemini chat_reply failed: %s", exc)

        # Transparent fallback when GEMINI_API_KEY is not configured or temporarily unavailable
        low = message.lower()
        if safety_alert:
            reply = (
                "Safety Notice: Please keep a safe distance from any fallen, exposed, or sparking electrical lines "
                "and do not touch wet surfaces or metal poles nearby. Treat damaged wires as energized until verified "
                "by qualified line personnel. Use 'Report Complaint' with the Emergency checkbox enabled (Priority 0) "
                "and contact your local electricity emergency helpline (e.g., 1912)."
                "\n\n(Note: Gemini AI assistant is currently unavailable on the server; this is a built-in safety response.)"
            )
            actions = ["Report Emergency (Priority 0)"]
        elif "status" in low or "track" in low or "reference" in low:
            reply = (
                "To track a grievance, sign in and open 'My Complaints' or enter your reference number (e.g., BV-2026-XXXXXX) "
                "on the tracking screen. Workflow stages: Submitted → Under Review → Assigned → In Progress → Resolved → Closed."
                "\n\n(Note: Gemini API key is not configured in backend/.env; showing standard platform guidance.)"
            )
            actions = ["My Complaints", "Report Complaint"]
        elif "register" in low or "submit" in low or "report" in low or "complaint" in low:
            reply = (
                "To file a complaint, open 'Submit Complaint', choose your category and district/division, provide location details "
                "(or grant optional GPS permission), and optionally attach a photo or voice note (Odia/English). "
                "Every report receives a unique tracking reference number."
                "\n\n(Note: Gemini API key is not configured in backend/.env; showing standard platform guidance.)"
            )
            actions = ["Report Complaint"]
        else:
            reply = (
                "I'm currently operating in limited fallback mode because GEMINI_API_KEY is not configured on the backend server. "
                "You can still submit and track complaints, explore the GIS map, and use all dashboards. For immediate electrical "
                "hazards, stay clear of the area, submit an Emergency complaint, and call 1912."
            )
            actions = ["Report Complaint", "Live Map"]

        return {
            "reply": reply,
            "available": False,
            "provider": "fallback-guidance",
            "model": None,
            "safety_alert": safety_alert,
            "suggested_actions": actions,
        }


gemini_service = GeminiService()
