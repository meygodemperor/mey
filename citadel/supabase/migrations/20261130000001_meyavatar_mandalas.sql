-- ============================================================================
-- Migration: meyavatar_mandalas
-- Purpose:   The Enlighten mandala — one row per mandala per user. The client
--            owns the id (`m-<uuid>`) and updated_at; sync converges on
--            updated_at, last-writer-wins. `type` seats sun/lightning axials
--            or the way gateway; `words` is the per-eye bottom-tag map keyed
--            by element (wheel, fire, earth, air, water, cross, sky, abyss,
--            shadow, tree, sun, lightning).
-- ============================================================================

create table if not exists public.meyavatar_mandalas (
  id         text not null primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null default '',
  type       text not null default 'sun' check (type in ('sun', 'lightning', 'way')),
  words      jsonb not null default '{}'::jsonb check (jsonb_typeof(words) = 'object'),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

comment on table public.meyavatar_mandalas is
  'Enlighten mandalas — title, type (sun/lightning axial or way gateway) and per-eye words per user.';

create index if not exists meyavatar_mandalas_user_updated_idx
  on public.meyavatar_mandalas (user_id, updated_at desc);

alter table public.meyavatar_mandalas enable row level security;

grant select, insert, update, delete on public.meyavatar_mandalas to authenticated;

create policy "meyavatar_mandalas: owner select"
  on public.meyavatar_mandalas for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyavatar_mandalas: owner insert"
  on public.meyavatar_mandalas for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_mandalas: owner update"
  on public.meyavatar_mandalas for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_mandalas: owner delete"
  on public.meyavatar_mandalas for delete
  to authenticated
  using ((select auth.uid()) = user_id);
