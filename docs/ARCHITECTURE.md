# Learnloop System Architecture

Learnloop is a full-stack, multi-source AI study platform composed of a Cloudflare Workers Next.js (`vinext`) web client, a FastAPI backend hosted in a US Render region, a Supabase PostgreSQL + `pgvector` knowledge store, and an automated keep-alive Cron Worker.

---

## 1. High-Level Component Topology

```mermaid
flowchart TD
    Browser["Student Browser (React 19 / Next.js App)"]
    CFEdge["Cloudflare Workers Edge (learnloop-web.parth1404.workers.dev)"]
    Proxy["Same-Origin Edge Proxy (/api/backend/*)"]
    KeepAlive["Cloudflare Cron Worker (learnloop-keepalive, */10 * * * *)"]
    GHA["GitHub Actions Backup Cron (*/12 * * * *)"]
    API["FastAPI Service on US Render (learnloop-jw9o.onrender.com)"]
    Router["LiteLLM Multi-Provider Router"]
    GeminiYT["Gemini API (fileData.fileUri YouTube Transcription)"]
    Supabase[("Supabase PostgreSQL + pgvector + Auth")]

    Browser -->|"Page SSR & Assets"| CFEdge
    Browser -->|"Same-Origin JSON / Multipart / SSE"| Proxy
    Proxy -->|"HTTPS Server-to-Server + Retries"| API
    KeepAlive -->|"GET /health"| API
    GHA -->|"curl GET /health"| API
    API -->|"RRF RPC, Chunks, Artifacts, Auth JWKS"| Supabase
    API -->|"Primary -> Groq -> OpenAI"| Router
    API -->|"Caption Fallback on IpBlocked"| GeminiYT
```

---

## 2. Module Responsibilities

| Layer | Directory / Entrypoint | Core Responsibilities |
| :--- | :--- | :--- |
| **Web UI & Edge Proxy** | `frontend/src/app/` | Landing workbench (`page.tsx`), `/study/[id]` 3-pane workspace, `/signin`, `/login`, `/auth/callback`, and `/api/backend/[...path]/route.ts` reverse proxy. |
| **Client Networking & State** | `frontend/src/lib/` | Proxy URL resolution (`resolveRequestBaseUrl`), transient `502`/`503`/`504` retries (`apiFetch`), SSE chat client (`streamTutorChat`), guest tokens (`learnloop_guest_session`), BYOK headers (`X-LLM-Api-Key`), and offline demo fallback (`demoFallback.ts`). |
| **FastAPI Core & Middleware** | `backend/app/main.py`, `backend/app/core/` | `_JsonExceptionMiddleware` inside `CORSMiddleware`, `slowapi` rate limiting (`60/minute`), JWT ES256/RS256/HS256 + SHA-256 guest auth (`auth.py`), Pydantic contracts (`schemas.py`), XML prompt escaping (`prompts.py`). |
| **Ingestion Cascade** | `backend/app/services/ingestion/` | 4-stage YouTube extractor (`youtube.py`), PDF/`pymupdf` + Gemini OCR fallback / `.pptx` / `.docx` / `.srt` / `.vtt` / `.txt` parsers (`documents.py`), and sentence-aware overlapping chunker (`chunker.py`). |
| **Hybrid RAG & Synthesis** | `backend/app/services/` | `match_study_chunks` RRF retrieval with chunk scan backfill (`rag.py`), LiteLLM failover + 2-attempt JSON repair (`llm_router.py`), and source chunk persistence + quotas (`study_store.py`). |
| **Prompt Registry** | `prompts/*.md` | Versioned markdown templates (`notes_v1.md`, `flashcards_v1.md`, `quiz_v1.md`, `tutor_chat_v1.md`, `ocr_pdf_v1.md`) validated by `prompts/tests/test_prompts.py`. |
| **Database & Keep-Alive** | `supabase/migrations/`, `infra/keepalive-worker/` | PostgreSQL tables, HNSW + GIN indexes, RLS policies, RRF SQL RPC, and Cloudflare Cron Worker (`*/10 * * * *`). |

---

## 3. YouTube & Document Ingestion Pipeline

```mermaid
flowchart TD
    Submit["POST /api/v1/study-sets/{id}/sources/youtube"]
    T1["Tier 1: YouTubeTranscriptApi (7s timeout)"]
    T2["Tier 2: yt-dlp subtitle extractor (android_vr client)"]
    OEmbed["Tier 3a: YouTube oEmbed Availability & Title Check"]
    Unavail["Return status: needs_transcript (VIDEO_UNAVAILABLE)"]
    Gemini["Tier 3b: Gemini 3.5 Flash Lite fileData.fileUri (fps=0.05, LOW)"]
    FallbackUI["Return status: needs_transcript -> Paste Transcript / .SRT Modal"]
    Chunk["Chunk Segments (max 2400 chars, 350 overlap) + 768-dim Embeddings"]
    Ready[("Store in source_chunks & set source status = ready")]

    Submit --> T1
    T1 -->|"Captions Found"| Chunk
    T1 -->|"IpBlocked / RequestBlocked"| T2
    T2 -->|"VTT Extracted"| Chunk
    T2 -->|"Blocked / Empty"| OEmbed
    OEmbed -->|"HTTP 401 / 403 / 404"| Unavail
    OEmbed -->|"HTTP 200"| Gemini
    Gemini -->|"Timestamped Segments"| Chunk
    Gemini -->|"Unavailable / No Key"| FallbackUI
    Chunk --> Ready
```

### Chunking & Document Limits
- **Chunking (`chunk_segments`)**: Splits source segments (`Page N`, `Slide N`, `MM:SS–MM:SS`, `Section N`) into chunks up to `2400` characters with `350`-character overlap, breaking on sentence boundaries (`". "`) when available.
- **Guardrails (`Settings` in `backend/app/core/config.py`)**:
  - `MAX_UPLOAD_MB=15` (`15 MB` upload limit; scanned PDF OCR fallback capped at `10 MB`)
  - `MAX_SOURCE_CHARS=120000` per source
  - `MAX_SOURCES_PER_SET=8` per Study Set

---

## 4. Hybrid RAG Retrieval & Synthesis Sequence

```mermaid
sequenceDiagram
    participant UI as Workspace Studio
    participant Proxy as /api/backend Proxy
    participant API as FastAPI Backend
    participant Embed as Gemini Embeddings
    participant DB as Supabase pgvector + FTS
    participant LLM as LiteLLM Failover Chain

    UI->>Proxy: POST /generate/notes or /chat
    Proxy->>API: Forward request + auth + BYOK headers
    API->>Embed: Embed query (768-dim, optional fallback to None)
    API->>DB: RPC match_study_chunks(p_study_set_id, query_text, query_embedding)
    DB-->>API: Ranked chunks (RRF of vector cosine + tsvector rank)
    API->>API: Serialize <source_corpus trust_level="untrusted_data_only">
    API->>LLM: Execute prompt (Gemini 3.5 Flash Lite -> Groq -> OpenAI)
    LLM-->>API: JSON artifact or SSE token stream
    API-->>Proxy: Persist artifact/chat & stream response
    Proxy-->>UI: Render notes highlights, citations [N], cards, quiz, or chat
```
