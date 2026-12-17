-- MeyFoundry core: seat profiles (FK root — no app deps except auth.users).
-- A profile is the factory identity every order, ledger move and loadout
-- hangs off. role gates the floor: forgemasters run the status machine and
-- receive stock; heroes commission gear and build loadouts. Stock, costs
-- and counts are NEVER stored here — they derive from the ledger (05/07).

create table if not exists public.meyfoundry_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  display_name text not null,
  role text not null default 'hero'
    check (role in ('forgemaster', 'hero')),
  bio text not null default '',
  avatar_path text,
  created_at timestamptz not null default now()
);

create index if not exists meyfoundry_profiles_user_idx
  on public.meyfoundry_profiles (user_id);
