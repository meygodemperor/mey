-- MeyAgency acceptances + objective checks + attestations.
-- A hero accepts a quest (one acceptance per hero per quest). Progress
-- is per-objective checks (the offline mirror queues these). Completion
-- proof is quorum 2: the quest owner's attest PLUS the participant's
-- own confirm — unique(acceptance_id, kind) allows exactly one of each,
-- so the quorum can never be padded with repeat attestations.

create table if not exists public.meyagency_acceptances (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.meyagency_quests (id) on delete cascade,
  hero_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  status text not null default 'active'
    check (status in ('active', 'submitted', 'completed', 'failed', 'dropped')),
  progress_note text not null default '',
  submitted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (quest_id, hero_id)
);

create index if not exists meyagency_acceptances_hero_idx
  on public.meyagency_acceptances (hero_id, created_at desc);
create index if not exists meyagency_acceptances_quest_idx
  on public.meyagency_acceptances (quest_id, status);

create table if not exists public.meyagency_objective_checks (
  acceptance_id uuid not null references public.meyagency_acceptances (id) on delete cascade,
  objective_id uuid not null references public.meyagency_objectives (id) on delete cascade,
  checked_by uuid references public.meyagency_profiles (id) on delete set null,
  checked_at timestamptz not null default now(),
  primary key (acceptance_id, objective_id)
);

create table if not exists public.meyagency_attestations (
  id uuid primary key default gen_random_uuid(),
  acceptance_id uuid not null references public.meyagency_acceptances (id) on delete cascade,
  attester_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  kind text not null check (kind in ('owner', 'participant')),
  created_at timestamptz not null default now(),
  unique (acceptance_id, kind)
);
