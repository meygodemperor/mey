-- meyparadise security log + Superium directory.
-- FK order: homes/devices/profiles <- security_events;
-- citadels <- link_requests; homes/citadels <- announcements.
-- Lock/arm states are recorded entries only (the owner logs them);
-- the current state shown in the UI is the latest recorded event.

create table if not exists public.meyparadise_security_events (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  device_id uuid references public.meyparadise_devices (id) on delete set null,
  kind text not null default 'event'
    check (kind in ('lock', 'arm', 'disarm', 'event', 'check')),
  state text not null default '' check (length(state) <= 80),
  note text not null default '' check (length(note) <= 300),
  recorded_by uuid references public.meyparadise_profiles (id) on delete set null,
  recorded_at timestamptz not null default now()
);
comment on table public.meyparadise_security_events is
  'Security log: recorded lock/arm/disarm states and events. Latest lock and arm rows are the current recorded states.';
create index if not exists meyparadise_security_home_idx
  on public.meyparadise_security_events (home_id, recorded_at desc);

create table if not exists public.meyparadise_citadels (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null default '',
  country text not null default '',
  keeper_name text not null default '',
  blurb text not null default '' check (length(blurb) <= 500),
  status text not null default 'listed' check (status in ('listed', 'linked')),
  created_at timestamptz not null default now()
);
comment on table public.meyparadise_citadels is
  'Superium directory: other citadel homes (seeded demo rows) that homes can request links to.';

create table if not exists public.meyparadise_link_requests (
  id uuid primary key default gen_random_uuid(),
  from_home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  to_citadel_id uuid not null references public.meyparadise_citadels (id) on delete cascade,
  message text not null default '' check (length(message) <= 500),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (from_home_id, to_citadel_id)
);
comment on table public.meyparadise_link_requests is
  'Link requests between my home and a Superium citadel; one live row per home+citadel pair.';

create table if not exists public.meyparadise_announcements (
  id uuid primary key default gen_random_uuid(),
  citadel_id uuid references public.meyparadise_citadels (id) on delete cascade,
  home_id uuid references public.meyparadise_homes (id) on delete cascade,
  title text not null check (length(title) between 3 and 200),
  body text not null default '' check (length(body) <= 1000),
  created_at timestamptz not null default now(),
  check (citadel_id is not null or home_id is not null)
);
comment on table public.meyparadise_announcements is
  'Shared Superium announcements: from a directory citadel, or from my own home (home_id set).';
create index if not exists meyparadise_announcements_idx
  on public.meyparadise_announcements (created_at desc);
