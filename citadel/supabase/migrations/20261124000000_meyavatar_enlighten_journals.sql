-- ============================================================================
-- Migration: meyavatar_enlighten_journals
-- Purpose:   The Enlighten journal — one row per entry per user. The client
--            owns the id (`j-<uuid>`) and updated_at; sync converges on
--            updated_at, last-writer-wins. Newest first by day.
-- ============================================================================

create table if not exists public.meyavatar_enlighten_journals (
  id         text not null primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null default '',
  day        text not null default '',
  eye        text not null default '',
  content    text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

comment on table public.meyavatar_enlighten_journals is
  'Enlighten journal entries — title, day, eye and markdown body per user.';

create index if not exists meyavatar_enlighten_journals_user_day_idx
  on public.meyavatar_enlighten_journals (user_id, day desc);

alter table public.meyavatar_enlighten_journals enable row level security;

grant select, insert, update, delete on public.meyavatar_enlighten_journals to authenticated;

create policy "meyavatar_enlighten_journals: owner select"
  on public.meyavatar_enlighten_journals for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyavatar_enlighten_journals: owner insert"
  on public.meyavatar_enlighten_journals for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_enlighten_journals: owner update"
  on public.meyavatar_enlighten_journals for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_enlighten_journals: owner delete"
  on public.meyavatar_enlighten_journals for delete
  to authenticated
  using ((select auth.uid()) = user_id);
