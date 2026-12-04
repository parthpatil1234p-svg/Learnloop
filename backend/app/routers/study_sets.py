from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import ActorContext, resolve_actor
from app.core.schemas import CreateStudySetRequest, StudySetSummary
from app.services.db import require_supabase
from app.services.study_store import get_authorized_study_set

router = APIRouter(prefix="/api/v1/study-sets", tags=["study-sets"])


@router.get("", response_model=list[StudySetSummary])
async def list_study_sets(actor: ActorContext = Depends(resolve_actor)) -> list[StudySetSummary]:
    client = require_supabase()

    # Always return public demo study set(s) plus sets owned by the resolved actor
    or_parts = ["is_demo.eq.true"]
    if actor.user_id:
        or_parts.append(f"owner_id.eq.{actor.user_id}")
    if actor.guest_token_hash:
        or_parts.append(f"guest_token_hash.eq.{actor.guest_token_hash}")

    res = (
        client.table("study_sets")
        .select("id, title, description, is_demo, created_at, updated_at, sources(id)")
        .or_(",".join(or_parts))
        .order("is_demo", desc=True)
        .order("updated_at", desc=True)
        .execute()
    )

    summaries: list[StudySetSummary] = []
    for row in res.data or []:
        summaries.append(
            StudySetSummary(
                id=row["id"],
                title=row["title"],
                description=row.get("description") or "",
                is_demo=bool(row.get("is_demo")),
                source_count=len(row.get("sources") or []),
                created_at=row.get("created_at"),
                updated_at=row.get("updated_at"),
            )
        )
    return summaries


@router.post("", response_model=StudySetSummary, status_code=status.HTTP_201_CREATED)
async def create_study_set(
    payload: CreateStudySetRequest,
    actor: ActorContext = Depends(resolve_actor),
) -> StudySetSummary:
    if not actor.user_id and not actor.guest_token_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing authentication or X-Guest-Session header.",
        )

    client = require_supabase()
    insert_data: dict[str, Any] = {
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "is_demo": False,
        "owner_id": actor.user_id,
        "guest_token_hash": None if actor.user_id else actor.guest_token_hash,
    }
    res = client.table("study_sets").insert(insert_data).execute()
    row = (res.data or [])[0]
    return StudySetSummary(
        id=row["id"],
        title=row["title"],
        description=row.get("description") or "",
        is_demo=False,
        source_count=0,
        created_at=row.get("created_at"),
        updated_at=row.get("updated_at"),
    )


@router.get("/{study_set_id}")
async def get_study_set_detail(
    study_set_id: str,
    actor: ActorContext = Depends(resolve_actor),
) -> dict[str, Any]:
    study_set = get_authorized_study_set(study_set_id, actor, require_write=False)
    client = require_supabase()

    sources = (
        client.table("sources")
        .select("*")
        .eq("study_set_id", study_set_id)
        .order("created_at", desc=False)
        .execute()
        .data
        or []
    )
    artifacts = (
        client.table("study_artifacts")
        .select("*")
        .eq("study_set_id", study_set_id)
        .order("created_at", desc=True)
        .execute()
        .data
        or []
    )
    progress = (
        client.table("flashcard_progress")
        .select("*")
        .eq("study_set_id", study_set_id)
        .eq("actor_key", actor.actor_key)
        .execute()
        .data
        or []
    )
    chat_history = (
        client.table("chat_messages")
        .select("*")
        .eq("study_set_id", study_set_id)
        .eq("actor_key", actor.actor_key)
        .order("created_at", desc=False)
        .limit(60)
        .execute()
        .data
        or []
    )

    return {
        "study_set": study_set,
        "sources": sources,
        "artifacts": artifacts,
        "flashcard_progress": progress,
        "chat_messages": chat_history,
    }


@router.delete("/{study_set_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_study_set(
    study_set_id: str,
    actor: ActorContext = Depends(resolve_actor),
) -> None:
    get_authorized_study_set(study_set_id, actor, require_write=True)
    client = require_supabase()
    client.table("study_sets").delete().eq("id", study_set_id).execute()


@router.post("/claim")
async def claim_guest_study_sets(actor: ActorContext = Depends(resolve_actor)) -> dict[str, int]:
    """Attach guest-created study sets to a newly signed-in Supabase user."""
    if not actor.user_id or not actor.guest_token_hash:
        return {"migrated_count": 0}
    client = require_supabase()
    res = (
        client.table("study_sets")
        .update({"owner_id": actor.user_id, "guest_token_hash": None})
        .eq("guest_token_hash", actor.guest_token_hash)
        .is_("owner_id", "null")
        .execute()
    )
    return {"migrated_count": len(res.data or [])}
