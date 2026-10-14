-- ============================================================================
-- Migration: meygod_trial_system
-- Purpose:   The MeyGod trials backend — profiles, daily trial entries, and an
--            immutable seal ledger. All tables are `meygod_`-prefixed so this
--            Supabase project can host every Mey enterprise as a monolith.
-- Tables:    public.meygod_profiles
--            public.meygod_trial_entries
--            public.meygod_trial_seals
-- Notes:     RLS is enabled inline and fail-closed. Sealed entries are frozen
--            by a trigger, not by RLS (RLS cannot see the row's new state).
--            Power / rank / multipliers are recomputed in the app and only
--            frozen into the seal ledger at seal time.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Shared updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.meygod_touch_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. meygod_profiles — the shared, ecosystem-wide identity card
-- ----------------------------------------------------------------------------
create table public.meygod_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.meygod_profiles is
  'Shared Mey profile — one row per auth user, auto-created on signup.';

alter table public.meygod_profiles enable row level security;

revoke all on table public.meygod_profiles from anon, authenticated;
grant select, insert, update on table public.meygod_profiles to authenticated;

create policy "meygod_profiles: signed-in read"
  on public.meygod_profiles for select
  to authenticated
  using (true);

create policy "meygod_profiles: owner insert"
  on public.meygod_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meygod_profiles: owner update"
  on public.meygod_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger meygod_profiles_touch_updated_at
  before update on public.meygod_profiles
  for each row execute function public.meygod_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Auto-create a profile when a user signs up
-- ----------------------------------------------------------------------------
create or replace function public.meygod_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.meygod_profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger meygod_on_auth_user_created
  after insert on auth.users
  for each row execute function public.meygod_handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. meygod_trial_entries — one wide row per user per day
-- ----------------------------------------------------------------------------
create table public.meygod_trial_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  date         date not null,

  -- The four chosen elements. Null until the hero makes a call.
  marks_air    text check (marks_air   in ('refusal', 'try', 'pass', 'boon')),
  marks_water  text check (marks_water in ('refusal', 'try', 'pass', 'boon')),
  marks_earth  text check (marks_earth in ('refusal', 'try', 'pass', 'boon')),
  marks_fire   text check (marks_fire  in ('refusal', 'try', 'pass', 'boon')),

  -- Resolved failure: auto-computed or manually overridden upward.
  abyss        text check (abyss in ('refusal', 'try', 'pass', 'boon')),
  abyss_manual boolean not null default false,

  -- Free-text notes, one per card.
  note_air     text not null default '',
  note_water   text not null default '',
  note_earth   text not null default '',
  note_fire    text not null default '',
  note_sky     text not null default '',
  note_abyss   text not null default '',
  note_sun     text not null default '',

  -- Which directions the hero has manifested today.
  cast_air     boolean not null default false,
  cast_water   boolean not null default false,
  cast_earth   boolean not null default false,
  cast_fire    boolean not null default false,
  cast_sky     boolean not null default false,
  cast_abyss   boolean not null default false,
  cast_sun     boolean not null default false,

  sealed       boolean not null default false,
  sealed_at    timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (user_id, date)
);

comment on table public.meygod_trial_entries is
  'One row per user per local day. Wide by design: seven fixed cards, no joins.';

create index meygod_trial_entries_user_date_idx
  on public.meygod_trial_entries (user_id, date desc);

alter table public.meygod_trial_entries enable row level security;

revoke all on table public.meygod_trial_entries from anon, authenticated;
grant select, insert, update, delete on table public.meygod_trial_entries to authenticated;

create policy "meygod_trial_entries: owner select"
  on public.meygod_trial_entries for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meygod_trial_entries: owner insert"
  on public.meygod_trial_entries for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meygod_trial_entries: owner update"
  on public.meygod_trial_entries for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meygod_trial_entries: owner delete"
  on public.meygod_trial_entries for delete
  to authenticated
  using ((select auth.uid()) = user_id and sealed = false);

create trigger meygod_trial_entries_touch_updated_at
  before update on public.meygod_trial_entries
  for each row execute function public.meygod_touch_updated_at();

-- A sealed day is immutable. Raising here (rather than in RLS) lets us see
-- the row's current `sealed` value and read it in the same statement.
create or replace function public.meygod_prevent_sealed_update()
returns trigger
language plpgsql
as $$
begin
  if old.sealed then
    raise exception 'meygod: trial entry % is sealed and cannot be modified', old.id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger meygod_trial_entries_freeze_when_sealed
  before update on public.meygod_trial_entries
  for each row execute function public.meygod_prevent_sealed_update();

-- ----------------------------------------------------------------------------
-- 5. meygod_trial_seals — the immutable score ledger
-- ----------------------------------------------------------------------------
create table public.meygod_trial_seals (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  entry_id         uuid not null references public.meygod_trial_entries(id) on delete cascade,
  date             date not null,

  -- Frozen at seal time so history never shifts if scoring laws change.
  element_sum      integer not null,
  sky_rank         text not null,
  sky_multiplier   numeric(4, 2) not null,
  abyss_multiplier numeric(4, 2) not null,
  power            integer not null,
  power_rank       text not null,

  sealed_at        timestamptz not null default now(),

  unique (user_id, date)
);

comment on table public.meygod_trial_seals is
  'Append-only ledger of sealed days with frozen scores. No update, no delete.';

create index meygod_trial_seals_user_date_idx
  on public.meygod_trial_seals (user_id, date desc);

alter table public.meygod_trial_seals enable row level security;

revoke all on table public.meygod_trial_seals from anon, authenticated;
grant select, insert on table public.meygod_trial_seals to authenticated;

create policy "meygod_trial_seals: owner select"
  on public.meygod_trial_seals for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meygod_trial_seals: owner insert"
  on public.meygod_trial_seals for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- No update / delete policies: the ledger is append-only by construction.
