-- MeyAgency core: hero/founder profiles + seasons (FK roots — no deps in
-- this app). A profile is the identity quests, worlds, stakes and ledger
-- rows hang off; user_id links the sign-in account (null until a demo
-- seat is claimed by scripts/seed-auth.mjs). Points are NEVER stored
-- here — balances derive from meyagency_ledger (see stats view, mig 09).
-- Points are in-app only: no crypto, no blockchain, no cash value.

create table if not exists public.meyagency_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  handle text not null unique check (handle ~ '^@[a-zA-Z0-9_.-]+$'),
  display_name text not null,
  city text not null default '',
  kind text not null default 'hero'
    check (kind in ('founder', 'hero')),
  bio text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists meyagency_profiles_user_idx
  on public.meyagency_profiles (user_id);

create table if not exists public.meyagency_seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
