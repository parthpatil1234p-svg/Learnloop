from fastapi import APIRouter, Response

from app.core.config import get_settings
from app.services.db import get_supabase_client

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, object]:
    settings = get_settings()
    db_ok = False
    client = get_supabase_client()
    if client is not None:
        try:
            client.table("study_sets").select("id").limit(1).execute()
            db_ok = True
        except Exception:
            db_ok = False

    return {
        "status": "ok",
        "service": "learnloop-api",
        "db_ok": db_ok,
        "providers_configured": {
            "gemini": bool(settings.gemini_api_key),
            "groq": bool(settings.groq_api_key),
            "openai": bool(settings.openai_api_key),
        },
    }


@router.head("/health", include_in_schema=False)
async def health_check_head() -> Response:
    """Lightweight HTTP HEAD health probe for UptimeRobot and external uptime monitors."""
    return Response(status_code=200)
