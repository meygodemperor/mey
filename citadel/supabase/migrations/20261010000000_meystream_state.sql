-- ============================================================================
-- Migration: meystream_state
-- Purpose:   MeyStream live state — the singleton stream row, per-day admin
--            overrides, and the admin allowlist. One Supabase monolith hosts
--            every Mey enterprise, so all tables are `meystream_`-prefixed.
-- Tables:    public.meystream_state      (singleton id = 1, public read)
--            public.meystream_overrides  (one row per calendar date)
--            public.meystream_admins     (admin allowlist by auth user id)
-- Notes:     RLS is fail-closed. The stage reads anonymously; only admins
--            (and the service role used by the Pi manager) may write.
--            Apply in the Supabase dashboard SQL editor, then regenerate
--            @meygod/core database types:
--              supabase gen types typescript --project-id foabpjdrkjuybprnrgzv
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. meystream_state — singleton row (id = 1) with everything the stage shows
-- ----------------------------------------------------------------------------
create table public.meystream_state (
  id             integer primary key check (id = 1),
  topic          text not null default 'Awakening',
  project        text not null default '',
  labor          integer not null default 1,
  day            integer not null default 1,
  session        integer,
  series         text not null default '12 Labors of GodEmperor',
  category       text not null default 'Software & Game Development',
  twitch_channel text not null default '',
  live           boolean not null default false,
  source         text not null default 'none'
                 check (source in ('laptop', 'fallback', 'none')),
  heartbeat_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.meystream_state is
  'MeyStream singleton live state — the one row the stage renders.';

insert into public.meystream_state (id) values (1)
  on conflict (id) do nothing;

alter table public.meystream_state enable row level security;

revoke all on table public.meystream_state from anon, authenticated;
grant select on table public.meystream_state to anon, authenticated;
grant insert, update, delete on table public.meystream_state to authenticated;

create policy "meystream_state: public read"
  on public.meystream_state for select
  to anon, authenticated
  using (true);

create policy "meystream_state: admin write"
  on public.meystream_state for all
  to authenticated
  using (exists (select 1 from public.meystream_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meystream_admins a where a.user_id = (select auth.uid())));

create trigger meystream_state_touch_updated_at
  before update on public.meystream_state
  for each row execute function public.meygod_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 2. meystream_overrides — per-day admin overrides (midnight rollover reads these)
-- ----------------------------------------------------------------------------
create table public.meystream_overrides (
  stream_date date primary key,
  topic       text,
  project     text,
  session     integer,
  category    text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.meystream_overrides is
  'MeyStream per-day overrides — NULL columns fall back to Crucify canon.';

alter table public.meystream_overrides enable row level security;

revoke all on table public.meystream_overrides from anon, authenticated;
grant select on table public.meystream_overrides to anon, authenticated;
grant insert, update, delete on table public.meystream_overrides to authenticated;

create policy "meystream_overrides: public read"
  on public.meystream_overrides for select
  to anon, authenticated
  using (true);

create policy "meystream_overrides: admin write"
  on public.meystream_overrides for all
  to authenticated
  using (exists (select 1 from public.meystream_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meystream_admins a where a.user_id = (select auth.uid())));

create trigger meystream_overrides_touch_updated_at
  before update on public.meystream_overrides
  for each row execute function public.meygod_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. meystream_admins — admin allowlist (insert your auth user id to bootstrap)
-- ----------------------------------------------------------------------------
create table public.meystream_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.meystream_admins is
  'MeyStream admin allowlist — bootstrap: insert into meystream_admins (user_id) values (''<auth-user-uuid>'');';

alter table public.meystream_admins enable row level security;

revoke all on table public.meystream_admins from anon, authenticated;
grant select on table public.meystream_admins to authenticated;

create policy "meystream_admins: owner read"
  on public.meystream_admins for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 4. Realtime — the stage subscribes to the singleton row
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.meystream_state;
alter publication supabase_realtime add table public.meystream_overrides;
