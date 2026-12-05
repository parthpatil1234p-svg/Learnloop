import asyncio
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.auth import ActorContext, resolve_actor
from app.core.config import get_settings
from app.core.schemas import SourceResponse, TextIngestRequest, YouTubeIngestRequest
from app.services.db import require_supabase
from app.services.ingestion.chunker import SourceSegment
from app.services.ingestion.documents import LegacyFormatError, extract_uploaded_document
from app.services.ingestion.youtube import (
    YouTubeExtractionResult,
    extract_youtube_transcript,
    extract_youtube_video_id,
    fallback_youtube_with_gemini,
)
from app.services.llm_router import ByokOverride
from app.services.study_store import (
    enforce_source_quota,
    extract_byok,
    get_authorized_study_set,
    persist_source_chunks,
)

router = APIRouter(prefix="/api/v1/study-sets/{study_set_id}/sources", tags=["sources"])


def _to_source_response(row: dict[str, Any]) -> SourceResponse:
    return SourceResponse(
        id=row["id"],
        study_set_id=row["study_set_id"],
        source_type=row["source_type"],
        title=row["title"],
        origin_url=row.get("origin_url"),
        status=row["status"],
        error_code=row.get("error_code"),
        error_message=row.get("error_message"),
        char_count=row.get("char_count", 0),
        token_estimate=row.get("token_estimate", 0),
        metadata=row.get("metadata") or {},
        created_at=row.get("created_at"),
    )


@router.post("/youtube", response_model=SourceResponse)
async def ingest_youtube_source(
    study_set_id: str,
    payload: YouTubeIngestRequest,
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> SourceResponse:
    get_authorized_study_set(study_set_id, actor, require_write=True)
    enforce_source_quota(study_set_id)

    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(
                extract_youtube_transcript, payload.url, custom_title=payload.title
            ),
            timeout=7.0,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except TimeoutError:
        video_id = extract_youtube_video_id(payload.url) or "video"
        result = YouTubeExtractionResult(
            video_id=video_id,
            status="needs_transcript",
            title=payload.title or f"YouTube Lecture ({video_id})",
            segments=[],
            error_code="YOUTUBE_TIMEOUT",
            error_message=(
                "Automated YouTube caption fetching timed out on the server. "
                "Paste the video transcript or upload an .srt/.vtt caption file below to continue immediately."
            ),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"YouTube caption extractor encountered an unexpected error ({type(exc).__name__}). Paste the transcript manually to continue.",
        ) from exc

    used_gemini_fallback = False
    if result.status == "needs_transcript" and result.error_code != "VIDEO_UNAVAILABLE":
        gemini_byok_key = (
            byok.api_key
            if byok and byok.api_key and (not byok.provider or byok.provider.lower() == "gemini")
            else None
        )
        result = await fallback_youtube_with_gemini(
            result,
            custom_title=payload.title,
            byok_api_key=gemini_byok_key,
        )
        used_gemini_fallback = result.status == "ready"

    client = require_supabase()
    inserted = (
        client.table("sources")
        .insert(
            {
                "study_set_id": study_set_id,
                "source_type": "youtube",
                "title": result.title,
                "origin_url": payload.url,
                "status": "processing" if result.status == "ready" else "needs_transcript",
                "error_code": result.error_code,
                "error_message": result.error_message,
                "metadata": {
                    "video_id": result.video_id,
                    **({"extraction_fallback": "gemini-youtube-uri"} if used_gemini_fallback else {}),
                },
            }
        )
        .execute()
    )
    row = (inserted.data or [])[0]

    if result.status == "ready" and result.segments:
        await persist_source_chunks(
            study_set_id=study_set_id,
            source_id=row["id"],
            segments=result.segments,
            byok=byok,
        )
        refreshed = client.table("sources").select("*").eq("id", row["id"]).single().execute()
        return _to_source_response(refreshed.data)

    return _to_source_response(row)


@router.post("/file", response_model=SourceResponse)
async def ingest_file_source(
    study_set_id: str,
    file: UploadFile = File(...),
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> SourceResponse:
    get_authorized_study_set(study_set_id, actor, require_write=True)
    enforce_source_quota(study_set_id)
    settings = get_settings()

    data = await file.read()
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.max_upload_mb} MB limit for reliable processing.",
        )

    filename = file.filename or "document.txt"
    try:
        extraction = await extract_uploaded_document(filename, data, byok=byok)
    except LegacyFormatError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse '{filename}': {exc}",
        ) from exc

    if not extraction.segments:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"No readable text found inside '{filename}'.",
        )

    client = require_supabase()
    inserted = (
        client.table("sources")
        .insert(
            {
                "study_set_id": study_set_id,
                "source_type": extraction.source_type,
                "title": filename,
                "status": "processing",
                "metadata": {"used_ocr": extraction.used_ocr, "size_bytes": len(data)},
            }
        )
        .execute()
    )
    row = (inserted.data or [])[0]

    await persist_source_chunks(
        study_set_id=study_set_id,
        source_id=row["id"],
        segments=extraction.segments,
        byok=byok,
    )
    refreshed = client.table("sources").select("*").eq("id", row["id"]).single().execute()
    return _to_source_response(refreshed.data)


@router.post("/text", response_model=SourceResponse)
async def ingest_text_source(
    study_set_id: str,
    payload: TextIngestRequest,
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> SourceResponse:
    get_authorized_study_set(study_set_id, actor, require_write=True)
    client = require_supabase()

    if payload.source_id_to_complete:
        existing = (
            client.table("sources")
            .select("*")
            .eq("id", payload.source_id_to_complete)
            .eq("study_set_id", study_set_id)
            .limit(1)
            .execute()
            .data
        )
        if not existing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pending source not found.")
        source_id = existing[0]["id"]
        segments = [SourceSegment(locator="Manual Transcript", text=payload.content)]
    else:
        enforce_source_quota(study_set_id)
        inserted = (
            client.table("sources")
            .insert(
                {
                    "study_set_id": study_set_id,
                    "source_type": "text",
                    "title": payload.title.strip(),
                    "status": "processing",
                    "metadata": {"manual_paste": True},
                }
            )
            .execute()
        )
        source_id = (inserted.data or [])[0]["id"]
        segments = [SourceSegment(locator="Pasted Section", text=payload.content)]

    await persist_source_chunks(
        study_set_id=study_set_id,
        source_id=source_id,
        segments=segments,
        byok=byok,
    )
    refreshed = client.table("sources").select("*").eq("id", source_id).single().execute()
    return _to_source_response(refreshed.data)


@router.delete("/{source_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_source(
    study_set_id: str,
    source_id: str,
    actor: ActorContext = Depends(resolve_actor),
) -> None:
    get_authorized_study_set(study_set_id, actor, require_write=True)
    client = require_supabase()
    client.table("sources").delete().eq("id", source_id).eq("study_set_id", study_set_id).execute()
