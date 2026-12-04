-- Hardening: immutable function search_path, initplan-safe RLS, single permissive SELECT, and missing FK index

alter function public.match_study_chunks(
  uuid,
  text,
  extensions.vector(768),
  integer,
  double precision,
  double precision,
  integer
) set search_path = public, extensions;

alter function public.touch_study_set_updated_at() set search_path = public;

create index if not exists idx_quiz_attempts_artifact_id
  on public.quiz_attempts (artifact_id);

-- Fix multiple permissive SELECT policies + initplan re-evaluation on study_sets
drop policy if exists "Read own or demo study sets" on public.study_sets;
create policy "Read own or demo study sets"
  on public.study_sets for select
  using (is_demo = true or (select auth.uid()) = owner_id);

drop policy if exists "Manage own study sets" on public.study_sets;
drop policy if exists "Insert own study sets" on public.study_sets;
create policy "Insert own study sets"
  on public.study_sets for insert
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Update own study sets" on public.study_sets;
create policy "Update own study sets"
  on public.study_sets for update
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Delete own study sets" on public.study_sets;
create policy "Delete own study sets"
  on public.study_sets for delete
  using ((select auth.uid()) = owner_id);

-- Initplan-safe SELECT policies on child tables
drop policy if exists "Read sources of accessible sets" on public.sources;
create policy "Read sources of accessible sets"
  on public.sources for select
  using (
    exists (
      select 1 from public.study_sets ss
      where ss.id = sources.study_set_id
        and (ss.is_demo = true or ss.owner_id = (select auth.uid()))
    )
  );

drop policy if exists "Read chunks of accessible sets" on public.source_chunks;
create policy "Read chunks of accessible sets"
  on public.source_chunks for select
  using (
    exists (
      select 1 from public.study_sets ss
      where ss.id = source_chunks.study_set_id
        and (ss.is_demo = true or ss.owner_id = (select auth.uid()))
    )
  );

drop policy if exists "Read artifacts of accessible sets" on public.study_artifacts;
create policy "Read artifacts of accessible sets"
  on public.study_artifacts for select
  using (
    exists (
      select 1 from public.study_sets ss
      where ss.id = study_artifacts.study_set_id
        and (ss.is_demo = true or ss.owner_id = (select auth.uid()))
    )
  );

-- Explicit actor-scoped RLS policies for progress, attempts, and tutor chat tables
drop policy if exists "Manage own flashcard progress" on public.flashcard_progress;
create policy "Manage own flashcard progress"
  on public.flashcard_progress for all
  using (actor_key = 'user:' || ((select auth.uid())::text))
  with check (actor_key = 'user:' || ((select auth.uid())::text));

drop policy if exists "Manage own quiz attempts" on public.quiz_attempts;
create policy "Manage own quiz attempts"
  on public.quiz_attempts for all
  using (actor_key = 'user:' || ((select auth.uid())::text))
  with check (actor_key = 'user:' || ((select auth.uid())::text));

drop policy if exists "Manage own chat messages" on public.chat_messages;
create policy "Manage own chat messages"
  on public.chat_messages for all
  using (actor_key = 'user:' || ((select auth.uid())::text))
  with check (actor_key = 'user:' || ((select auth.uid())::text));
