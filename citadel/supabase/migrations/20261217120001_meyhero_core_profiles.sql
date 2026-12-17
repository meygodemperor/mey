-- MeyHero core: hero profiles (FK root — no deps). A profile is the hero
-- identity every deed, attestation and ledger row hangs off; user_id links
-- the sign-in account (null for seeded/campaign-created heroes who have not
-- claimed a seat yet). Hero Points are NEVER stored here — they are summed
-- from meyhero_ledger (see meyhero_hero_stats view, migration 05).

create table if not exists public.meyhero_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  handle text not null unique check (handle ~ '^@[a-zA-Z0-9_.-]+$'),
  display_name text not null,
  city text not null default '',
  path text not null default 'Guardian'
    check (path in ('Guardian', 'Sage', 'Spark', 'Warden')),
  bio text not null default '',
  avatar_path text,
  created_at timestamptz not null default now()
);

create index if not exists meyhero_profiles_user_idx
  on public.meyhero_profiles (user_id);
