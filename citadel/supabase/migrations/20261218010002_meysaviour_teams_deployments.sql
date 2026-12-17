-- MeySaviour teams + deployments. One live deployment per team at a time
-- (partial unique index); coverage per incident is derived in app reads
-- from live deployments joined to teams.

create table public.meysaviour_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  base_area text not null default '',
  skills text[] not null default '{}',
  availability text not null default 'available'
    check (availability in ('available', 'deployed', 'standby', 'rest')),
  capacity_people int not null default 0 check (capacity_people >= 0),
  lead_name text not null default '',
  lead_user_id uuid references public.meysaviour_profiles (user_id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.meysaviour_profiles
  add column team_id uuid references public.meysaviour_teams (id) on delete set null;

create table public.meysaviour_deployments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.meysaviour_teams (id) on delete cascade,
  incident_id uuid not null references public.meysaviour_incidents (id) on delete cascade,
  role_label text not null default '',
  status text not null default 'enroute'
    check (status in ('enroute', 'onsite', 'complete', 'cancelled')),
  deployed_at timestamptz not null default now(),
  returns_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index meysaviour_deployments_incident_idx on public.meysaviour_deployments (incident_id, status);
create unique index meysaviour_deployments_one_live_team_idx
  on public.meysaviour_deployments (team_id)
  where status in ('enroute', 'onsite');

alter table public.meysaviour_teams enable row level security;
alter table public.meysaviour_deployments enable row level security;
