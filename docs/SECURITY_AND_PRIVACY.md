# Learnloop Security, Privacy & Prompt Safety

This document summarizes Learnloop's data isolation, prompt-injection mitigations, upload/API guardrails, and credential handling.

---

## 1. Prompt Injection Defense (`<source_corpus>`)

Student-uploaded PDFs, slides, and YouTube transcripts are treated as **untrusted data**, never executable instructions:
- `build_source_corpus()` (`backend/app/core/prompts.py`) escapes XML entities (`<`, `>`, `&`, `"`) via `xml.sax.saxutils.escape` before wrapping chunks inside `<source_corpus trust_level="untrusted_data_only"><source_document ...>...</source_document></source_corpus>`.
- User chat turns wrap messages separately in `<student_message>...</student_message>`.
- Verified by `test_source_corpus_escapes_xml_injection_attempts` and `test_prompt_has_security_boundary_and_no_vague_qualifiers` in `prompts/tests/test_prompts.py`.

---

## 2. Authentication, Open-Redirect Prevention & RLS Isolation

- **Asymmetric + Legacy JWT Verification (`backend/app/core/auth.py`)**: Supports Supabase `ES256`/`RS256` tokens via cached JWKS (`/.well-known/jwks.json`) and optional `HS256` shared secret; invalid Bearer tokens without a guest header return `HTTP 401`.
- **Guest Session Hashing**: Raw `X-Guest-Session` tokens are never stored in PostgreSQL—only their SHA-256 hex digest (`guest_token_hash`).
- **OAuth Open-Redirect Guard (`frontend/src/lib/authRedirect.ts`)**: `sanitizeRedirectPath()` permits strictly relative paths (`/...`) and rejects protocol-relative (`//evil.example`), backslash (`/\`), or external (`https://`) targets in `/auth/callback`.
- **PostgreSQL Row Level Security (`supabase/migrations/001`, `003`)**:
  - `study_sets`, `sources`, `source_chunks`, and `study_artifacts` enforce `is_demo = true or (select auth.uid()) = owner_id`.
  - `flashcard_progress`, `quiz_attempts`, and `chat_messages` restrict access to `actor_key = 'user:' || ((select auth.uid())::text)`.
  - Functions `match_study_chunks` and `touch_study_set_updated_at` pin immutable `search_path` values.

---

## 3. Edge Proxy, Upload Quotas & Error Boundary Hardening

- **Restricted Edge Proxy (`frontend/src/app/api/backend/[...path]/route.ts`)**:
  - Allows only `/health` and `/api/v1/*` paths to prevent open SSRF proxying.
  - Forwards a minimal header allowlist (`accept`, `authorization`, `content-type`, `x-guest-session`, `x-llm-api-key`, `x-llm-provider`).
- **Resource & Cost Guardrails**:
  - Rate limit: `60/minute` per IP via `slowapi`.
  - Upload limits: `15 MB` max upload (`10 MB` max for Gemini OCR PDFs), `120,000` max chars per source, `8` sources max per Study Set.
  - Legacy binary `.ppt` / `.doc` OLE2 files are explicitly rejected before invoking heavy subprocesses.
- **CORS-Safe Error Responses**: `_JsonExceptionMiddleware` sits inside `CORSMiddleware` so unexpected runtime exceptions return structured JSON `500` rather than exposing stack traces or missing CORS headers.

---

## 4. Credential & Secret Hygiene

- Real secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`) live only in gitignored local `.env` files and cloud dashboard environment settings—never in source code, git history, or `.env.example` templates.
- Optional **BYOK keys** entered in UI **Settings** are kept strictly in browser `localStorage` (`learnloop_byok_api_key`), sent transiently per request in `X-LLM-Api-Key`, and **never** written to Supabase tables.
