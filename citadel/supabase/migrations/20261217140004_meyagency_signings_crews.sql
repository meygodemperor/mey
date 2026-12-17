-- MeyAgency signings (agency <-> hero roster) + crews (squads mustered
-- for a quest). A signing is the agency's claim on a hero: unique per
-- agency+hero pair, status walks pending -> signed -> released. Crews
-- are captain-led groups, optionally mustered against one quest.

create table if not exists public.meyagency_signings (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  hero_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  note text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'signed', 'released')),
  created_at timestamptz not null default now(),
  unique (agency_id, hero_id)
);

create index if not exists meyagency_signings_agency_idx
  on public.meyagency_signings (agency_id, status);

create table if not exists public.meyagency_crews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  captain_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  quest_id uuid references public.meyagency_quests (id) on delete set null,
  motto text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists meyagency_crews_captain_idx
  on public.meyagency_crews (captain_id);

create table if not exists public.meyagency_crew_members (
  crew_id uuid not null references public.meyagency_crews (id) on delete cascade,
  profile_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (crew_id, profile_id)
);

create index if not exists meyagency_crew_members_profile_idx
  on public.meyagency_crew_members (profile_id);
