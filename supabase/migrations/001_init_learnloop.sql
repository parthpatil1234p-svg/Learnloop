-- Learnloop Initial Schema + Hybrid pgvector & FTS Retrieval
-- Run in Supabase SQL Editor or via Supabase CLI migrations

create extension if not exists vector with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- 1. Study Sets (Multi-Source Notebooks)
create table if not exists public.study_sets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  guest_token_hash text,
  is_demo boolean not null default false,
  title text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_sets_owner_id on public.study_sets (owner_id);
create index if not exists idx_study_sets_guest_hash on public.study_sets (guest_token_hash);
create index if not exists idx_study_sets_demo on public.study_sets (is_demo) where is_demo = true;

-- 2. Ingested Sources inside a Study Set
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  source_type text not null check (source_type in ('youtube', 'pdf', 'pptx', 'docx', 'text')),
  title text not null,
  origin_url text,
  status text not null default 'queued' check (status in ('queued', 'processing', 'ready', 'needs_transcript', 'failed')),
  error_code text,
  error_message text,
  char_count integer not null default 0,
  token_estimate integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_sources_study_set_id on public.sources (study_set_id);

-- 3. Chunked Content with 768-dim Gemini Embedding + Postgres FTS
create table if not exists public.source_chunks (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  chunk_index integer not null,
  locator text not null default 'Section 1',
  content text not null,
  embedding extensions.vector(768),
  fts tsvector generated always as (to_tsvector('english', content)) stored,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_source_chunks_study_set_id on public.source_chunks (study_set_id);
create index if not exists idx_source_chunks_source_id on public.source_chunks (source_id);
create index if not exists idx_source_chunks_fts on public.source_chunks using gin (fts);
create index if not exists idx_source_chunks_embedding_hnsw
  on public.source_chunks using hnsw (embedding extensions.vector_cosine_ops);

-- 4. Generated Study Artifacts (Notes, Flashcards, Quizzes)
create table if not exists public.study_artifacts (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  artifact_type text not null check (artifact_type in ('notes', 'flashcards', 'quiz')),
  variant text not null default 'default',
  prompt_version text not null default 'v1.0.0',
  model_used text not null default 'gemini/gemini-2.5-flash',
  content jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_study_artifacts_set_type on public.study_artifacts (study_set_id, artifact_type, created_at desc);

-- 5. Flashcard Spaced-Repetition / Confidence Mastery Progress
create table if not exists public.flashcard_progress (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  artifact_id uuid not null references public.study_artifacts(id) on delete cascade,
  card_id text not null,
  actor_key text not null,
  confidence text not null check (confidence in ('again', 'hard', 'good', 'easy')),
  review_count integer not null default 1,
  updated_at timestamptz not null default now(),
  unique (artifact_id, card_id, actor_key)
);

create index if not exists idx_flashcard_progress_actor on public.flashcard_progress (study_set_id, actor_key);

-- 6. Quiz Attempts & Missed Question Tracking
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  artifact_id uuid not null references public.study_artifacts(id) on delete cascade,
  actor_key text not null,
  score integer not null,
  total integer not null,
  answers jsonb not null default '{}'::jsonb,
  missed_question_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_actor on public.quiz_attempts (study_set_id, actor_key, created_at desc);

-- 7. Grounded AI Tutor Chat History
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  actor_key text not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  grounding_mode text not null default 'strict' check (grounding_mode in ('strict', 'general_allowed')),
  socratic_mode boolean not null default false,
  model_used text not null default 'gemini/gemini-2.5-flash',
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_actor on public.chat_messages (study_set_id, actor_key, created_at asc);

-- 8. Hybrid Search RPC with Reciprocal Rank Fusion (RRF) & Graceful FTS Fallback
create or replace function public.match_study_chunks(
  p_study_set_id uuid,
  query_text text,
  query_embedding extensions.vector(768) default null,
  match_count integer default 8,
  full_text_weight double precision default 1.0,
  semantic_weight double precision default 1.0,
  rrf_k integer default 50
)
returns table (
  id uuid,
  source_id uuid,
  source_title text,
  source_type text,
  chunk_index integer,
  locator text,
  content text,
  score double precision
)
language sql
stable
as $$
with full_text as (
  select
    sc.id,
    row_number() over (
      order by ts_rank_cd(sc.fts, websearch_to_tsquery('english', query_text)) desc, sc.chunk_index asc
    ) as rank_ix
  from public.source_chunks sc
  where sc.study_set_id = p_study_set_id
    and coalesce(trim(query_text), '') <> ''
    and sc.fts @@ websearch_to_tsquery('english', query_text)
  order by rank_ix
  limit least(match_count, 30) * 2
),
semantic as (
  select
    sc.id,
    row_number() over (order by sc.embedding <=> query_embedding) as rank_ix
  from public.source_chunks sc
  where sc.study_set_id = p_study_set_id
    and query_embedding is not null
    and sc.embedding is not null
  order by rank_ix
  limit least(match_count, 30) * 2
),
ranked as (
  select
    coalesce(ft.id, sem.id) as chunk_id,
    (
      coalesce(1.0 / (rrf_k + ft.rank_ix), 0.0) * full_text_weight +
      coalesce(1.0 / (rrf_k + sem.rank_ix), 0.0) * semantic_weight
    ) as rrf_score
  from full_text ft
  full outer join semantic sem on ft.id = sem.id
)
select
  sc.id,
  sc.source_id,
  s.title as source_title,
  s.source_type,
  sc.chunk_index,
  sc.locator,
  sc.content,
  ranked.rrf_score as score
from ranked
join public.source_chunks sc on sc.id = ranked.chunk_id
join public.sources s on s.id = sc.source_id
order by ranked.rrf_score desc
limit least(match_count, 30);
$$;

-- 9. Row Level Security (RLS)
alter table public.study_sets enable row level security;
alter table public.sources enable row level security;
alter table public.source_chunks enable row level security;
alter table public.study_artifacts enable row level security;
alter table public.flashcard_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.chat_messages enable row level security;

-- Authenticated owners & public demo sets can be read safely
drop policy if exists "Read own or demo study sets" on public.study_sets;
create policy "Read own or demo study sets"
  on public.study_sets for select
  using (is_demo = true or auth.uid() = owner_id);

drop policy if exists "Manage own study sets" on public.study_sets;
create policy "Manage own study sets"
  on public.study_sets for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Read sources of accessible sets" on public.sources;
create policy "Read sources of accessible sets"
  on public.sources for select
  using (
    exists (
      select 1 from public.study_sets ss
      where ss.id = sources.study_set_id
        and (ss.is_demo = true or ss.owner_id = auth.uid())
    )
  );

drop policy if exists "Read chunks of accessible sets" on public.source_chunks;
create policy "Read chunks of accessible sets"
  on public.source_chunks for select
  using (
    exists (
      select 1 from public.study_sets ss
      where ss.id = source_chunks.study_set_id
        and (ss.is_demo = true or ss.owner_id = auth.uid())
    )
  );

drop policy if exists "Read artifacts of accessible sets" on public.study_artifacts;
create policy "Read artifacts of accessible sets"
  on public.study_artifacts for select
  using (
    exists (
      select 1 from public.study_sets ss
      where ss.id = study_artifacts.study_set_id
        and (ss.is_demo = true or ss.owner_id = auth.uid())
    )
  );

-- updated_at trigger
create or replace function public.touch_study_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_study_sets_updated_at on public.study_sets;
create trigger trg_study_sets_updated_at
  before update on public.study_sets
  for each row execute function public.touch_study_set_updated_at();
