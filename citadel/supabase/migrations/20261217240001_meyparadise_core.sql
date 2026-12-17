-- meyparadise core: profiles, the owner's home, memberships, rooms.
-- FK order: auth.users <- profiles <- homes <- home_members/rooms.
-- MeyParadise is a home citadel OS on user-entered data only: every
-- device state and reading below is recorded by the owner/household,
-- never sensed. RLS lives in the ...06 migration; mutations go through
-- route handlers (service role stamps identity), so no client writes.

create table if not exists public.meyparadise_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique,
  display_name text not null,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);
comment on table public.meyparadise_profiles is
  'MeyParadise seats: the demo home owner plus household members, linked to auth users.';

create table if not exists public.meyparadise_homes (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.meyparadise_profiles (id) on delete cascade,
  name text not null,
  city text not null default '',
  country text not null default '',
  blurb text not null default '',
  tariff_cents_per_kwh int not null default 300 check (tariff_cents_per_kwh >= 0),
  created_at timestamptz not null default now()
);
comment on table public.meyparadise_homes is
  'A citadel home. tariff_cents_per_kwh is the owner-entered rate the energy ledger derives daily costs from.';

create table if not exists public.meyparadise_home_members (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  profile_id uuid not null references public.meyparadise_profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (home_id, profile_id)
);

create table if not exists public.meyparadise_rooms (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  name text not null,
  kind text not null default '',
  level text not null default 'ground' check (level in ('ground', 'upper', 'lower', 'outdoor')),
  grid_x int not null default 0,
  grid_y int not null default 0,
  grid_w int not null default 1 check (grid_w >= 1),
  grid_h int not null default 1 check (grid_h >= 1),
  sort int not null default 0,
  unique (home_id, name)
);
comment on table public.meyparadise_rooms is
  'Rooms on a floor-plan-ish grid (grid_x/grid_y/w/h cells) — the chain-slot room map reads these.';
create index if not exists meyparadise_rooms_home_idx
  on public.meyparadise_rooms (home_id, sort);
