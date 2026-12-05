# Learnloop API Reference

All client requests on deployed origins go through the same-origin proxy prefix `/api/backend/*`, which forwards to the FastAPI backend (`https://learnloop-jw9o.onrender.com`). Local development connects directly to `http://localhost:8000` (or through `/api/backend/*`).

---

## 1. Authentication, BYOK & Edge Proxy Headers

### Request Headers
| Header | Required | Purpose |
| :--- | :--- | :--- |
| `Authorization` | Optional (`Bearer <jwt>`) | Verified Supabase user JWT (`ES256`/`RS256` via JWKS or `HS256` via `SUPABASE_JWT_SECRET`). |
| `X-Guest-Session` | Optional (required for writes if unauthenticated) | Random UUID (`len >= 8`) stored in `localStorage.learnloop_guest_session` and SHA-256 hashed server-side (`guest:<hash>`). |
| `X-LLM-Api-Key` | Optional | User BYOK API key injected transiently into LiteLLM and Gemini YouTube fallback calls. |
| `X-LLM-Provider` | Optional | Preferred BYOK provider (`gemini`, `groq`, or `openai`). |

### Rate Limits & CORS
- **Rate Limit (`slowapi`)**: `60/minute` per client IP across routes (`HTTP 429` on breach).
- **CORS**: Allows `http://localhost:3000`, `http://127.0.0.1:3000`, `FRONTEND_URL`, and regex `^https://.*\.(vercel\.app|workers\.dev|pages\.dev)$`.
- **Exception Boundary (`_JsonExceptionMiddleware`)**: Registered inside `CORSMiddleware` so unhandled `500` errors still return JSON `{ "detail": "..." }` with CORS headers intact.

### Same-Origin Edge Proxy (`/api/backend/[...path]`)
- **Allowed Paths**: `/health` and `/api/v1/*` only (`HTTP 400` for other paths).
- **Timeout & Retries**: `85s` upstream timeout; automatically retries `GET`, `HEAD`, and `POST /api/v1/study-sets` once (`1.2s` backoff) on network drops or HTTP `502`/`503`/`504`.
- **Header Sanitization**: Forwards curated request headers (`accept`, `authorization`, `content-type`, `x-guest-session`, `x-llm-api-key`, `x-llm-provider`) and strips hop-by-hop/encoding headers on streamed/JSON responses.

---

## 2. Health Probe

### `GET /health` & `HEAD /health`
Verifies service uptime, Supabase reachability, and configured backend AI credentials.
- **Response (`200 OK`)**:
```json
{
  "status": "ok",
  "service": "learnloop-api",
  "db_ok": true,
  "providers_configured": {
    "gemini": true,
    "groq": false,
    "openai": false
  }
}
```
- `HEAD /health` returns `200 OK` with empty body for uptime monitors.

---

## 3. Study Sets (`/api/v1/study-sets`)

| Method | Path | Auth Rule | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/study-sets` | Any actor | Returns public demo set(s) plus sets owned by the resolved JWT `owner_id` or `X-Guest-Session` hash. |
| `POST` | `/api/v1/study-sets` | JWT or `X-Guest-Session` | Creates a private Study Set (`201 Created`). Body: `{ "title": string (2..140), "description": string (0..500) }`. |
| `GET` | `/api/v1/study-sets/{study_set_id}` | Owner or Demo | Returns `{ study_set, sources, artifacts, flashcard_progress, chat_messages }` (`chat_messages` limited to 60 oldest/recent per query order). |
| `DELETE` | `/api/v1/study-sets/{study_set_id}` | Owner (writes blocked on demo) | Deletes the Study Set and cascades child rows (`204 No Content`). |
| `POST` | `/api/v1/study-sets/claim` | Both JWT and `X-Guest-Session` | Reassigns guest Study Sets (`owner_id IS NULL`) matching `guest_token_hash` to `owner_id`. Returns `{ "migrated_count": integer }`. |

---

## 4. Source Ingestion (`/api/v1/study-sets/{study_set_id}/sources`)

Enforces `MAX_SOURCES_PER_SET=8` and `MAX_SOURCE_CHARS=120000`. All ingest endpoints require write ownership and return `SourceResponse`.

### `POST .../sources/youtube`
- **Body**: `{ "url": string, "title": string | null }`
- **Behavior**: Runs YouTube transcript/yt-dlp extraction (`7s` cap) → oEmbed check → Gemini `fileData.fileUri` fallback if blocked.
- **Error Responses**: `422` for malformed YouTube URLs; `502` on unexpected extractor failures; `200` with `status: "needs_transcript"` (`error_code`: `VIDEO_UNAVAILABLE`, `YOUTUBE_IP_BLOCKED`, `NO_CAPTIONS`, `YOUTUBE_TIMEOUT`, etc.) when manual completion is needed.

### `POST .../sources/file`
- **Body (`multipart/form-data`)**: `file` field (`<= 15 MB`).
- **Accepted Extensions**: `.pdf` (`pymupdf`, plus Gemini multimodal OCR fallback under `10 MB` when average chars/page < `50`), `.pptx`, `.docx`, `.txt`, `.md`, `.srt`, `.vtt`.
- **Errors**: `413` if file exceeds `MAX_UPLOAD_MB` (`15 MB`); `422` for legacy binary `.ppt`/`.doc` (`LegacyFormatError`) or empty/unsupported files.

### `POST .../sources/text`
- **Body**: `{ "title": string (1..180), "content": string (min 30 chars), "source_id_to_complete": string | null }`
- **Behavior**: Creates a new pasted-notes source or completes an existing `needs_transcript` source (`source_id_to_complete`), sets chunks + embeddings, and marks `status = "ready"`.

### `DELETE .../sources/{source_id}`
Deletes the specified source row and its `source_chunks` (`204 No Content`).

---

## 5. Study Generation & Active Recall (`/api/v1/study-sets/{study_set_id}`)

All `/generate/*` routes retrieve top-12 hybrid RRF chunks (`match_study_chunks`, max `24,000` context chars) and fail with `400 Bad Request` if no ready sources exist, or `503 Service Unavailable` (`RuntimeError` handler) if all configured LLM providers fail.

| Method | Path | Body Parameters | Artifact Stored & Returned |
| :--- | :--- | :--- | :--- |
| `POST` | `/generate/notes` | `{ "mode": "executive_summary" \| "structured_outline" \| "key_concepts" \| "eli5_cheatsheet", "focus_topic": string }` | `StructuredNotesSchema` (`overview`, `sections[]`, `key_terms[]`, `exam_takeaways[]`, `source_map[]`). |
| `POST` | `/generate/flashcards` | `{ "card_count": 8 \| 12 \| 16, "focus_topic": string }` | `FlashcardDeckSchema` (`deck_title`, `cards[]` with `front`, `back`, `hint`, `difficulty`, `citation_ref`, `source_map[]`). |
| `POST` | `/flashcards/progress` | `{ "artifact_id": string, "card_id": string, "confidence": "again" \| "hard" \| "good" \| "easy" }` | Upserts per-actor card mastery (`review_count` incremented on update). |
| `POST` | `/generate/quiz` | `{ "question_count": 5 \| 10 \| 15, "difficulty": "easy" \| "medium" \| "hard", "focus_topic": string }` | `McqQuizSchema` (4 distinct non-lazy options + 1-to-1 `option_rationales[]`, `correct_index`, `topic_tag`, `citation_ref`, `source_map[]`). |
| `POST` | `/quiz/attempt` | `{ "artifact_id": string, "answers": Record<card_id, number> }` | Grades server-side and stores `{ score, total, answers, missed_question_ids }`. |

---

## 6. Streaming AI Tutor Chat (`POST /api/v1/study-sets/{study_set_id}/chat`)

- **Body**: `{ "message": string (1..2000), "allow_general_knowledge": boolean, "socratic_mode": boolean }`
- **Context**: Retrieves top-8 chunks via `match_study_chunks` plus up to 8 most recent messages for `(study_set_id, actor_key)`.
- **Response (`text/event-stream`)**:
  1. `event: citations\ndata: SourceCitationRef[]`
  2. `event: token\ndata: {"text": "..."}` (streamed chunks)
  3. `event: done\ndata: {"model_used": "..."}` (after persisting assistant message)
  4. `event: error\ndata: {"detail": "..."}` (if streaming fails)
