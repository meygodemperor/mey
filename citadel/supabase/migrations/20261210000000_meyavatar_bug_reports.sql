-- ============================================================================
-- Migration: meyavatar_bug_reports
-- Purpose:   Bug reports filed from the in-app AI page. Client-owned ids
--            (`bug-<uuid>`); written to the local mirror first so reports
--            flush whenever connectivity returns, then converge here.
--            Owner-gated by RLS like every other MeyAvatar table.
-- ============================================================================

create table if not exists public.meyavatar_bug_reports (
  id         text not null primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null default '',
  details    text not null default '',
  context    jsonb not null default '{}'::jsonb,
  status     text not null default 'not_yet_completed'
               check (status in ('not_yet_completed', 'completed')),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

comment on table public.meyavatar_bug_reports is
  'MeyAvatar bug reports — offline-first mirror rows, synced from the device store.';

create index if not exists meyavatar_bug_reports_user_updated_idx
  on public.meyavatar_bug_reports (user_id, updated_at desc);

alter table public.meyavatar_bug_reports enable row level security;

grant select, insert, update, delete on public.meyavatar_bug_reports to authenticated;

create policy "meyavatar_bug_reports: owner select"
  on public.meyavatar_bug_reports for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyavatar_bug_reports: owner insert"
  on public.meyavatar_bug_reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_bug_reports: owner update"
  on public.meyavatar_bug_reports for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_bug_reports: owner delete"
  on public.meyavatar_bug_reports for delete
  to authenticated
  using ((select auth.uid()) = user_id);
