from typing import Any

from fastapi import Header, HTTPException, status

from app.core.auth import ActorContext, assert_study_set_access
from app.core.config import get_settings
from app.services.db import require_supabase
from app.services.ingestion.chunker import SourceSegment, chunk_segments
from app.services.llm_router import ByokOverride, embed_texts


def extract_byok(
    x_llm_api_key: str | None = Header(default=None),
    x_llm_provider: str | None = Header(default=None),
) -> ByokOverride:
    return ByokOverride(
        api_key=x_llm_api_key.strip() if x_llm_api_key and x_llm_api_key.strip() else None,
        provider=x_llm_provider.strip().lower() if x_llm_provider and x_llm_provider.strip() else None,
    )


def get_authorized_study_set(
    study_set_id: str,
    actor: ActorContext,
    *,
    require_write: bool = False,
) -> dict[str, Any]:
    client = require_supabase()
    res = client.table("study_sets").select("*").eq("id", study_set_id).limit(1).execute()
    rows = res.data or []
    study_set = rows[0] if rows else {}
    assert_study_set_access(study_set, actor, require_write=require_write)
    return study_set


async def persist_source_chunks(
    *,
    study_set_id: str,
    source_id: str,
    segments: list[SourceSegment],
    byok: ByokOverride | None = None,
) -> tuple[int, int]:
    """Chunk segments, generate optional embeddings, insert into Supabase, and update source metrics."""
    settings = get_settings()
    client = require_supabase()

    full_text = "\n".join(seg.text for seg in segments)
    if len(full_text) > settings.max_source_chars:
        trimmed_segments: list[SourceSegment] = []
        acc = 0
        for seg in segments:
            remaining = settings.max_source_chars - acc
            if remaining <= 0:
                break
            if len(seg.text) <= remaining:
                trimmed_segments.append(seg)
                acc += len(seg.text)
            else:
                trimmed_segments.append(SourceSegment(locator=seg.locator, text=seg.text[:remaining]))
                acc += remaining
                break
        segments = trimmed_segments
        full_text = "\n".join(seg.text for seg in segments)

    chunks = chunk_segments(segments)
    if not chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No readable study text could be extracted from this source.",
        )

    embeddings = await embed_texts([c.content for c in chunks], byok=byok)

    # Clear prior chunks if completing a previously blocked source
    client.table("source_chunks").delete().eq("source_id", source_id).execute()

    payloads: list[dict[str, Any]] = []
    for idx, chunk in enumerate(chunks):
        row: dict[str, Any] = {
            "study_set_id": study_set_id,
            "source_id": source_id,
            "chunk_index": chunk.chunk_index,
            "locator": chunk.locator,
            "content": chunk.content,
            "metadata": {"char_len": len(chunk.content)},
        }
        if embeddings and idx < len(embeddings):
            row["embedding"] = embeddings[idx]
        payloads.append(row)

    client.table("source_chunks").insert(payloads).execute()

    char_count = len(full_text)
    token_estimate = max(1, char_count // 4)
    client.table("sources").update(
        {
            "status": "ready",
            "error_code": None,
            "error_message": None,
            "char_count": char_count,
            "token_estimate": token_estimate,
        }
    ).eq("id", source_id).execute()

    return char_count, token_estimate


def enforce_source_quota(study_set_id: str) -> None:
    settings = get_settings()
    client = require_supabase()
    res = client.table("sources").select("id", count="exact").eq("study_set_id", study_set_id).execute()
    count = res.count if res.count is not None else len(res.data or [])
    if count >= settings.max_sources_per_set:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Source limit reached ({settings.max_sources_per_set} sources per Study Set).",
        )
