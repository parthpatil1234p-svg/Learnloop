import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.auth import ActorContext, resolve_actor
from app.core.prompts import build_source_corpus, load_prompt
from app.core.schemas import (
    FlashcardDeckSchema,
    FlashcardProgressRequest,
    GenerateFlashcardsRequest,
    GenerateNotesRequest,
    GenerateQuizRequest,
    McqQuizSchema,
    StructuredNotesSchema,
    SubmitQuizAttemptRequest,
)
from app.services.db import require_supabase
from app.services.llm_router import ByokOverride, generate_structured
from app.services.rag import retrieve_study_chunks
from app.services.study_store import extract_byok, get_authorized_study_set

router = APIRouter(prefix="/api/v1/study-sets/{study_set_id}", tags=["generation"])


async def _require_study_corpus(
    study_set_id: str,
    focus_topic: str,
    match_count: int,
    byok: ByokOverride,
) -> tuple[str, list[dict[str, Any]]]:
    query = focus_topic.strip() or "main concepts definitions mechanisms examples formulas"
    contexts, citations = await retrieve_study_chunks(
        study_set_id=study_set_id,
        query=query,
        match_count=match_count,
        byok=byok,
    )
    if not contexts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add at least one ready study source (YouTube, PDF, PPTX, DOCX, or pasted text) before generating.",
        )
    return build_source_corpus(contexts), [c.model_dump() for c in citations]


@router.post("/generate/notes")
async def generate_notes(
    study_set_id: str,
    payload: GenerateNotesRequest,
    request: Request,
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> dict[str, Any]:
    get_authorized_study_set(study_set_id, actor, require_write=False)
    corpus_xml, source_map = await _require_study_corpus(study_set_id, payload.focus_topic, 12, byok)

    schema_json = json.dumps(StructuredNotesSchema.model_json_schema(), indent=2)
    system_prompt = load_prompt("notes_v1.md").format(mode=payload.mode, schema_json=schema_json)
    user_prompt = f"Generate `{payload.mode}` study notes from this corpus.\n\n{corpus_xml}"
    if payload.focus_topic.strip():
        user_prompt = f"Focus topic: {payload.focus_topic.strip()}\n\n{user_prompt}"

    notes_obj, model_used = await generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        response_schema=StructuredNotesSchema,
        temperature=0.2,
        max_tokens=4096,
        byok=byok,
    )
    content_dict = notes_obj.model_dump()
    content_dict["source_map"] = source_map

    client = require_supabase()
    saved = (
        client.table("study_artifacts")
        .insert(
            {
                "study_set_id": study_set_id,
                "artifact_type": "notes",
                "variant": payload.mode,
                "prompt_version": "v1.0.0",
                "model_used": model_used,
                "content": content_dict,
            }
        )
        .execute()
    )
    return (saved.data or [])[0]


@router.post("/generate/flashcards")
async def generate_flashcards(
    study_set_id: str,
    payload: GenerateFlashcardsRequest,
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> dict[str, Any]:
    get_authorized_study_set(study_set_id, actor, require_write=False)
    corpus_xml, source_map = await _require_study_corpus(study_set_id, payload.focus_topic, 12, byok)

    schema_json = json.dumps(FlashcardDeckSchema.model_json_schema(), indent=2)
    system_prompt = load_prompt("flashcards_v1.md").format(
        card_count=payload.card_count,
        schema_json=schema_json,
    )
    user_prompt = f"Create up to {payload.card_count} Active Recall flashcards from this corpus.\n\n{corpus_xml}"
    if payload.focus_topic.strip():
        user_prompt = f"Focus topic: {payload.focus_topic.strip()}\n\n{user_prompt}"

    deck_obj, model_used = await generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        response_schema=FlashcardDeckSchema,
        temperature=0.15,
        max_tokens=3072,
        byok=byok,
    )
    content_dict = deck_obj.model_dump()
    content_dict["source_map"] = source_map

    client = require_supabase()
    saved = (
        client.table("study_artifacts")
        .insert(
            {
                "study_set_id": study_set_id,
                "artifact_type": "flashcards",
                "variant": str(payload.card_count),
                "prompt_version": "v1.0.0",
                "model_used": model_used,
                "content": content_dict,
            }
        )
        .execute()
    )
    return (saved.data or [])[0]


@router.post("/flashcards/progress")
async def record_flashcard_progress(
    study_set_id: str,
    payload: FlashcardProgressRequest,
    actor: ActorContext = Depends(resolve_actor),
) -> dict[str, Any]:
    get_authorized_study_set(study_set_id, actor, require_write=False)
    client = require_supabase()

    existing = (
        client.table("flashcard_progress")
        .select("id, review_count")
        .eq("artifact_id", payload.artifact_id)
        .eq("card_id", payload.card_id)
        .eq("actor_key", actor.actor_key)
        .limit(1)
        .execute()
        .data
    )
    if existing:
        row = existing[0]
        updated = (
            client.table("flashcard_progress")
            .update(
                {
                    "confidence": payload.confidence,
                    "review_count": int(row.get("review_count", 1)) + 1,
                }
            )
            .eq("id", row["id"])
            .execute()
        )
        return (updated.data or [])[0]

    inserted = (
        client.table("flashcard_progress")
        .insert(
            {
                "study_set_id": study_set_id,
                "artifact_id": payload.artifact_id,
                "card_id": payload.card_id,
                "actor_key": actor.actor_key,
                "confidence": payload.confidence,
                "review_count": 1,
            }
        )
        .execute()
    )
    return (inserted.data or [])[0]


@router.post("/generate/quiz")
async def generate_quiz(
    study_set_id: str,
    payload: GenerateQuizRequest,
    actor: ActorContext = Depends(resolve_actor),
    byok: ByokOverride = Depends(extract_byok),
) -> dict[str, Any]:
    get_authorized_study_set(study_set_id, actor, require_write=False)
    corpus_xml, source_map = await _require_study_corpus(study_set_id, payload.focus_topic, 12, byok)

    schema_json = json.dumps(McqQuizSchema.model_json_schema(), indent=2)
    system_prompt = load_prompt("quiz_v1.md").format(
        question_count=payload.question_count,
        difficulty=payload.difficulty,
        schema_json=schema_json,
    )
    user_prompt = (
        f"Create {payload.question_count} `{payload.difficulty}` diagnostic MCQs from this corpus.\n\n{corpus_xml}"
    )
    if payload.focus_topic.strip():
        user_prompt = f"Focus topic: {payload.focus_topic.strip()}\n\n{user_prompt}"

    quiz_obj, model_used = await generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        response_schema=McqQuizSchema,
        temperature=0.2,
        max_tokens=4096,
        byok=byok,
    )
    content_dict = quiz_obj.model_dump()
    content_dict["source_map"] = source_map

    client = require_supabase()
    saved = (
        client.table("study_artifacts")
        .insert(
            {
                "study_set_id": study_set_id,
                "artifact_type": "quiz",
                "variant": payload.difficulty,
                "prompt_version": "v1.0.0",
                "model_used": model_used,
                "content": content_dict,
            }
        )
        .execute()
    )
    return (saved.data or [])[0]


@router.post("/quiz/attempt")
async def submit_quiz_attempt(
    study_set_id: str,
    payload: SubmitQuizAttemptRequest,
    actor: ActorContext = Depends(resolve_actor),
) -> dict[str, Any]:
    get_authorized_study_set(study_set_id, actor, require_write=False)
    client = require_supabase()

    artifact_res = (
        client.table("study_artifacts")
        .select("*")
        .eq("id", payload.artifact_id)
        .eq("study_set_id", study_set_id)
        .limit(1)
        .execute()
        .data
    )
    if not artifact_res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz artifact not found.")

    questions = (artifact_res[0].get("content") or {}).get("questions") or []
    score = 0
    missed: list[str] = []
    for q in questions:
        qid = q["id"]
        if payload.answers.get(qid) == q["correct_index"]:
            score += 1
        else:
            missed.append(qid)

    saved = (
        client.table("quiz_attempts")
        .insert(
            {
                "study_set_id": study_set_id,
                "artifact_id": payload.artifact_id,
                "actor_key": actor.actor_key,
                "score": score,
                "total": len(questions),
                "answers": payload.answers,
                "missed_question_ids": missed,
            }
        )
        .execute()
    )
    return (saved.data or [])[0]
