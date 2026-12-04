from typing import Any

from app.core.schemas import ChunkContextItem, SourceCitationRef
from app.services.db import require_supabase
from app.services.llm_router import ByokOverride, embed_texts


async def retrieve_study_chunks(
    *,
    study_set_id: str,
    query: str,
    match_count: int = 8,
    max_context_chars: int = 24_000,
    byok: ByokOverride | None = None,
) -> tuple[list[ChunkContextItem], list[SourceCitationRef]]:
    """
    Retrieve top-K chunks via Supabase hybrid RRF (`match_study_chunks`), falling back
    to sequential chunks if no query-specific match exists so synthesis still covers the corpus.
    """
    client = require_supabase()

    query_embedding: list[float] | None = None
    if query.strip():
        vecs = await embed_texts([query], byok=byok)
        if vecs:
            query_embedding = vecs[0]

    rows: list[dict[str, Any]] = []
    if query.strip():
        rpc_params: dict[str, Any] = {
            "p_study_set_id": study_set_id,
            "query_text": query,
            "match_count": match_count,
        }
        if query_embedding is not None:
            rpc_params["query_embedding"] = query_embedding
        rpc_res = client.rpc("match_study_chunks", rpc_params).execute()
        rows = rpc_res.data or []

    # Fallback: if query returned sparse/zero matches (e.g. broad synthesis like "generate full notes"),
    # read evenly across all ready sources in the study set.
    if len(rows) < min(4, match_count):
        direct_res = (
            client.table("source_chunks")
            .select("id, source_id, chunk_index, locator, content, sources(title, source_type)")
            .eq("study_set_id", study_set_id)
            .order("chunk_index")
            .limit(match_count)
            .execute()
        )
        seen_ids = {r["id"] for r in rows}
        for item in direct_res.data or []:
            if item["id"] in seen_ids:
                continue
            src = item.get("sources") or {}
            rows.append(
                {
                    "id": item["id"],
                    "source_id": item["source_id"],
                    "source_title": src.get("title", "Study Source"),
                    "source_type": src.get("source_type", "text"),
                    "chunk_index": item["chunk_index"],
                    "locator": item["locator"],
                    "content": item["content"],
                }
            )

    contexts: list[ChunkContextItem] = []
    citations: list[SourceCitationRef] = []
    used_chars = 0

    for idx, row in enumerate(rows, start=1):
        content = str(row.get("content", ""))
        if used_chars + len(content) > max_context_chars and contexts:
            break
        used_chars += len(content)
        contexts.append(
            ChunkContextItem(
                ref=idx,
                source_id=str(row.get("source_id", "")),
                source_title=str(row.get("source_title", "Source")),
                source_type=str(row.get("source_type", "text")),
                locator=str(row.get("locator", "Section 1")),
                content=content,
            )
        )
        citations.append(
            SourceCitationRef(
                ref=idx,
                source_title=str(row.get("source_title", "Source")),
                locator=str(row.get("locator", "Section 1")),
                source_type=str(row.get("source_type", "text")),
            )
        )

    return contexts, citations
