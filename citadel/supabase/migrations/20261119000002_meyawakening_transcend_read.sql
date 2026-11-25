-- ============================================================================
-- Migration: meyawakening_transcend_read
-- Purpose:   Read eye detail — per-day log rows plus per-eye config.
--            Defaults live in code (universal); user rows are created lazily
--            on first customization and converge across devices.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Log rows — one per book entry per user per element per day
-- ----------------------------------------------------------------------------
create table if not exists public.meyawakening_transcend_read (
  user_id    uuid not null references auth.users(id) on delete cascade,
  element    text not null,
  day        text not null,
  idx        integer not null,
  book       text not null default '',
  amount     numeric,
  verdict    text check (verdict in ('yes', 'no')),
  updated_at timestamptz not null default now(),
  primary key (user_id, element, day, idx)
);

comment on table public.meyawakening_transcend_read is
  'Read log rows — per book entry, nullable amount and verdict (null = undecided).';

alter table public.meyawakening_transcend_read enable row level security;

grant select, insert, update, delete on public.meyawakening_transcend_read to authenticated;

create policy "meyawakening_transcend_read: owner select"
  on public.meyawakening_transcend_read for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_read: owner insert"
  on public.meyawakening_transcend_read for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_read: owner update"
  on public.meyawakening_transcend_read for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_read: owner delete"
  on public.meyawakening_transcend_read for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. Config — one row per user per element, day-independent
-- ----------------------------------------------------------------------------
create table if not exists public.meyawakening_transcend_read_config (
  user_id       uuid not null references auth.users(id) on delete cascade,
  element       text not null,
  target_unit   text not null default '',
  target_amount numeric,
  books         jsonb not null default '[]'::jsonb,
  updated_at    timestamptz not null default now(),
  primary key (user_id, element)
);

comment on table public.meyawakening_transcend_read_config is
  'Read config — target unit plus book name list. Created on first customization; code defaults otherwise.';

alter table public.meyawakening_transcend_read_config enable row level security;

grant select, insert, update, delete on public.meyawakening_transcend_read_config to authenticated;

create policy "meyawakening_transcend_read_config: owner select"
  on public.meyawakening_transcend_read_config for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_read_config: owner insert"
  on public.meyawakening_transcend_read_config for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_read_config: owner update"
  on public.meyawakening_transcend_read_config for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend_read_config: owner delete"
  on public.meyawakening_transcend_read_config for delete
  to authenticated
  using ((select auth.uid()) = user_id);
