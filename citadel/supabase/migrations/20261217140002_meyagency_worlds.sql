-- MeyAgency worlds: player-built quest worlds owned by a founder/hero
-- profile. A world groups quests and carries a Commons cover photo
-- (fail-soft; cover_url pins a confirmed hit, commons_query re-resolves).

create table if not exists public.meyagency_worlds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  commons_query text not null default '',
  cover_url text,
  cover_credit text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'live')),
  created_at timestamptz not null default now()
);

create index if not exists meyagency_worlds_owner_idx
  on public.meyagency_worlds (owner_id, created_at desc);
