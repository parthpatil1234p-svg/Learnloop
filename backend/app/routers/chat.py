import json
from collections.abc import AsyncIterator
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse

from app.core.auth import ActorContext, resolve_actor
from app.core.config import get_settings
from app.core.prompts import build_source_corpus, load_prompt
from app.core.schemas import ChatRequest
from app.services.db import require_supabase
from app.services.llm_router import ByokOverride, stream_chat_completion
from app.services.rag import retrieve_study_chunks
from app.services.study_store import extract_byok, get_authorized_study_set

router = APIRouter(prefix="/api/v1/study-sets/{study_set_id}/chat", tags=["chat"])


def _sse_event(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.post("")
async def stream_study_chat(
    study_set_id: str,
    payload: ChatRequest,
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> StreamingResponse:
    get_authorized_study_set(study_set_id, actor, require_write=False)
    contexts, citations = await retrieve_study_chunks(
        study_set_id=study_set_id,
        query=payload.message,
        match_count=8,
        byok=byok,
    )
    if not contexts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add at least one ready study source before asking questions in AI Tutor Chat.",
        )

    client = require_supabase()
    recent_history = (
        client.table("chat_messages")
        .select("role, content")
        .eq("study_set_id", study_set_id)
        .eq("actor_key", actor.actor_key)
        .order("created_at", desc=True)
        .limit(8)
        .execute()
        .data
        or []
    )
    ordered_history = [{"role": m["role"], "content": m["content"]} for m in reversed(recent_history)]

    system_prompt = load_prompt("tutor_chat_v1.md").format(
        allow_general_knowledge=str(payload.allow_general_knowledge).lower(),
        socratic_mode=str(payload.socratic_mode).lower(),
    )
    corpus_xml = build_source_corpus(contexts)

    messages_for_llm = [
        *ordered_history,
        {
            "role": "user",
            "content": (
                f"{corpus_xml}\n\n"
                "<student_message>\n"
                f"{payload.message.strip()}\n"
                "</student_message>"
            ),
        },
    ]

    # Persist user message immediately
    client.table("chat_messages").insert(
        {
            "study_set_id": study_set_id,
            "actor_key": actor.actor_key,
            "role": "user",
            "content": payload.message.strip(),
            "grounding_mode": "general_allowed" if payload.allow_general_knowledge else "strict",
            "socratic_mode": payload.socratic_mode,
        }
    ).execute()

    citation_dicts = [c.model_dump() for c in citations]

    async def event_generator() -> AsyncIterator[str]:
        yield _sse_event("citations", citation_dicts)
        collected: list[str] = []
        used_model = get_settings().primary_llm_model
        try:
            async for delta, model_name in stream_chat_completion(
                system_prompt=system_prompt,
                messages=messages_for_llm,
                temperature=0.1,
                max_tokens=2048,
                byok=byok,
            ):
                collected.append(delta)
                used_model = model_name
                yield _sse_event("token", {"text": delta})

            full_reply = "".join(collected).strip()
            client.table("chat_messages").insert(
                {
                    "study_set_id": study_set_id,
                    "actor_key": actor.actor_key,
                    "role": "assistant",
                    "content": full_reply,
                    "citations": citation_dicts,
                    "grounding_mode": "general_allowed" if payload.allow_general_knowledge else "strict",
                    "socratic_mode": payload.socratic_mode,
                    "model_used": used_model,
                }
            ).execute()
            yield _sse_event("done", {"model_used": used_model})
        except Exception as exc:
            yield _sse_event("error", {"detail": str(exc)})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
