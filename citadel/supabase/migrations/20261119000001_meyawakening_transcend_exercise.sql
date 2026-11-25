-- ============================================================================
-- Migration: meyawakening_transcend_exercise
-- Purpose:   Exercise eye detail — per-day log rows plus per-eye config.
--            Defaults live in code (universal); user rows are created lazily
--            on first customization and converge across devices.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Log rows — one per set (position-keyed) per user per element per day
-- ----------------------------------------------------------------------------
create table if not exists public.meyawakening_transcend_exercise (
  user_id    uuid not null references auth.users(id) on delete cascade,
  element    text not null,
  day        text not null,
  idx        integer not null,
  exercise   text not null default '',
  amount     numeric,
  verdict    text check (verdict in ('yes', 'no')),
  updated_at timestamptz not null default now(),
  primary key (user_id, element, day, idx)
);

comment on table public.meyawakening_transcend_exercise is
  'Exercise log rows — per set, nullable amount and verdict (null = undecided).';

alter table public.meyawakening_transcend_exercise enable row level security;

grant select, insert, update, delete on public.meyawakening_transcend_exercise to authenticated;

create policy "meyawakening_transcend_exercise: owner select"
  on public.meyawakening_transcend_exercise for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_exercise: owner insert"
  on public.meyawakening_transcend_exercise for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_exercise: owner update"
  on public.meyawakening_transcend_exercise for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_exercise: owner delete"
  on public.meyawakening_transcend_exercise for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. Config — one row per user per element, day-independent
-- ----------------------------------------------------------------------------
create table if not exists public.meyawakening_transcend_exercise_config (
  user_id         uuid not null references auth.users(id) on delete cascade,
  element         text not null,
  target_exercise text not null default '',
  target_amount   numeric,
  exercises       jsonb not null default '[]'::jsonb,
  updated_at      timestamptz not null default now(),
  primary key (user_id, element)
);

comment on table public.meyawakening_transcend_exercise_config is
  'Exercise config — target plus [{name, unit}] list. Created on first customization; code defaults otherwise.';

alter table public.meyawakening_transcend_exercise_config enable row level security;

grant select, insert, update, delete on public.meyawakening_transcend_exercise_config to authenticated;

create policy "meyawakening_transcend_exercise_config: owner select"
  on public.meyawakening_transcend_exercise_config for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_exercise_config: owner insert"
  on public.meyawakening_transcend_exercise_config for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_exercise_config: owner update"
  on public.meyawakening_transcend_exercise_config for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_exercise_config: owner delete"
  on public.meyawakening_transcend_exercise_config for delete
  to authenticated
  using ((select auth.uid()) = user_id);
