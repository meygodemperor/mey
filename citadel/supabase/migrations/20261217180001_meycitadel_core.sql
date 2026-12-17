-- meycitadel core: profiles, the Cape Town sanctuary, rooms, RLS helpers.
-- FK order: auth.users <- profiles; sanctuaries <- rooms.
create extension if not exists "btree_gist";

create table if not exists public.meycitadel_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique,
  handle text not null default '',
  display_name text not null,
  kind text not null check (kind in ('guest', 'keeper')),
  bio text not null default '',
  home_city text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.meycitadel_sanctuaries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  country text not null default 'South Africa',
  blurb text not null default '',
  check_in_time text not null default '14:00',
  check_out_time text not null default '11:00',
  created_at timestamptz not null default now()
);

create table if not exists public.meycitadel_rooms (
  id uuid primary key default gen_random_uuid(),
  sanctuary_id uuid not null references public.meycitadel_sanctuaries (id) on delete cascade,
  name text not null,
  kind text not null default '',
  sleeps int not null check (sleeps > 0),
  nightly_rate_cents int not null check (nightly_rate_cents >= 0),
  features text not null default '',
  sort int not null default 0
);

create index if not exists meycitadel_rooms_sanctuary_idx
  on public.meycitadel_rooms (sanctuary_id, sort);

-- RLS helpers: my profile row / keeper check for the signed-in user.
create or replace function public.meycitadel_my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.meycitadel_profiles where user_id = auth.uid() limit 1
$$;

create or replace function public.meycitadel_is_keeper()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.meycitadel_profiles
    where user_id = auth.uid() and kind = 'keeper'
  )
$$;
