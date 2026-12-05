# Learnloop Database Schema & Vector Retrieval

Learnloop uses Supabase PostgreSQL with the `vector` (`pgvector`) and `pgcrypto` extensions in schema `extensions`. Migrations live under `supabase/migrations/`.

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    STUDY_SETS ||--o{ SOURCES : contains
    STUDY_SETS ||--o{ SOURCE_CHUNKS : owns
    SOURCES ||--o{ SOURCE_CHUNKS : splits_into
    STUDY_SETS ||--o{ STUDY_ARTIFACTS : stores
    STUDY_SETS ||--o{ FLASHCARD_PROGRESS : tracks
    STUDY_ARTIFACTS ||--o{ FLASHCARD_PROGRESS : references
    STUDY_SETS ||--o{ QUIZ_ATTEMPTS : logs
    STUDY_ARTIFACTS ||--o{ QUIZ_ATTEMPTS : grades
    STUDY_SETS ||--o{ CHAT_MESSAGES : records
```

---

## 2. Tables & Indexes (`001_init_learnloop.sql`)

### `public.study_sets`
- `id uuid primary key default gen_random_uuid()`
- `owner_id uuid references auth.users(id) on delete cascade` (authenticated user owner)
- `guest_token_hash text` (SHA-256 hex digest of `X-Guest-Session` for unauthenticated ownership)
- `is_demo boolean not null default false`
- `title text not null`, `description text not null default ''`
- `created_at timestamptz`, `updated_at timestamptz` (auto-updated by `trg_study_sets_updated_at` → `touch_study_set_updated_at()`)
- **Indexes**: `idx_study_sets_owner_id`, `idx_study_sets_guest_hash`, partial `idx_study_sets_demo (where is_demo = true)`.

### `public.sources`
- `id uuid primary key default gen_random_uuid()`
- `study_set_id uuid not null references public.study_sets(id) on delete cascade`
- `source_type text check (source_type in ('youtube', 'pdf', 'pptx', 'docx', 'text'))`
- `title text not null`, `origin_url text`
- `status text check (status in ('queued', 'processing', 'ready', 'needs_transcript', 'failed'))`
- `error_code text`, `error_message text`
- `char_count integer default 0`, `token_estimate integer default 0`
- `metadata jsonb default '{}'::jsonb`, `created_at timestamptz`
- **Index**: `idx_sources_study_set_id`.

### `public.source_chunks`
- `id uuid primary key default gen_random_uuid()`
- `study_set_id uuid not null`, `source_id uuid not null`
- `chunk_index integer not null`, `locator text not null default 'Section 1'`, `content text not null`
- `embedding extensions.vector(768)` (Gemini 768-dim embedding, nullable for FTS fallback)
- `fts tsvector generated always as (to_tsvector('english', content)) stored`
- `metadata jsonb`, `created_at timestamptz`
- **Indexes**: `idx_source_chunks_study_set_id`, `idx_source_chunks_source_id`, GIN `idx_source_chunks_fts`, HNSW `idx_source_chunks_embedding_hnsw` (`extensions.vector_cosine_ops`).

### `public.study_artifacts`
- `id uuid primary key`, `study_set_id uuid not null`
- `artifact_type text check (artifact_type in ('notes', 'flashcards', 'quiz'))`
- `variant text default 'default'` (e.g., `structured_outline`, `8`, `medium`)
- `prompt_version text default 'v1.0.0'`, `model_used text`, `content jsonb not null`
- **Index**: `idx_study_artifacts_set_type (study_set_id, artifact_type, created_at desc)`.

### `public.flashcard_progress`, `public.quiz_attempts`, & `public.chat_messages`
- Scoped per `actor_key` (`user:<uid>`, `guest:<sha256>`, or `public:demo`).
- `flashcard_progress`: `unique (artifact_id, card_id, actor_key)`, `confidence in ('again', 'hard', 'good', 'easy')`, `review_count integer`.
- `quiz_attempts`: stores `score`, `total`, `answers jsonb`, `missed_question_ids jsonb`, plus `idx_quiz_attempts_artifact_id` (`003`).
- `chat_messages`: stores `role ('user' | 'assistant')`, `content`, `citations jsonb`, `grounding_mode ('strict' | 'general_allowed')`, `socratic_mode boolean`, `model_used`.

---

## 3. Hybrid Search RPC (`public.match_study_chunks`)

Combines full-text keyword ranking (`websearch_to_tsquery('english', query_text)` on `fts`) and semantic cosine distance (`embedding <=> query_embedding`) using **Reciprocal Rank Fusion (RRF)** (`rrf_k = 50`):
```text
rrf_score = full_text_weight / (rrf_k + ft_rank) + semantic_weight / (rrf_k + sem_rank)
```
If `query_embedding` is `NULL` (e.g., embedding quota limit or missing key), the semantic CTE yields zero rows cleanly and retrieval degrades seamlessly to PostgreSQL full-text ranking, with `rag.py` also backfilling sequential chunks when total matches `< min(4, match_count)`.

---

## 4. Migrations & RLS Hardening

1. [`001_init_learnloop.sql`](../supabase/migrations/001_init_learnloop.sql): Extensions, core tables, vector/FTS indexes, `match_study_chunks`, initial RLS policies, and `updated_at` trigger.
2. [`002_seed_demo_studyset.sql`](../supabase/migrations/002_seed_demo_studyset.sql): Seeds the public read-only demo Study Set (`11111111-1111-4111-8111-111111111111` — *Transformer Architecture & Self-Attention*) with notes, flashcards, quiz, and chunks.
3. [`003_security_and_rls_hardening.sql`](../supabase/migrations/003_security_and_rls_hardening.sql):
   - Locks `search_path` on `match_study_chunks` (`public, extensions`) and `touch_study_set_updated_at` (`public`).
   - Wraps `auth.uid()` inside `(select auth.uid())` across RLS policies for initplan performance and removes duplicate permissive `SELECT` policies on `study_sets`.
   - Adds actor-scoped RLS policies on `flashcard_progress`, `quiz_attempts`, and `chat_messages`, plus `idx_quiz_attempts_artifact_id`.
