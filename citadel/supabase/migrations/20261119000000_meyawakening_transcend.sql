-- ============================================================================
-- Migration: meyawakening_transcend
-- Purpose:   The Transcend daily board — one row per user per element per
--            day. Missing row means off; a new device-local day resets the
--            board by key. Old days persist as history; clients pull today.
-- ============================================================================

create table if not exists public.meyawakening_transcend (
  user_id    uuid not null references auth.users(id) on delete cascade,
  element    text not null,
  day        text not null,
  status     text not null default 'off'
             check (status in ('off', 'done')),
  note       text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, element, day)
);

comment on table public.meyawakening_transcend is
  'Transcend daily board — per-element status and note, keyed by device-local day.';

alter table public.meyawakening_transcend enable row level security;

grant select, insert, update, delete on public.meyawakening_transcend to authenticated;

create policy "meyawakening_transcend: owner select"
  on public.meyawakening_transcend for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyawakening_transcend: owner insert"
  on public.meyawakening_transcend for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend: owner update"
  on public.meyawakening_transcend for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_transcend: owner delete"
  on public.meyawakening_transcend for delete
  to authenticated
  using ((select auth.uid()) = user_id);
