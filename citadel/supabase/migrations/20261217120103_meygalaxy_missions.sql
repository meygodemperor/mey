-- MeyGalaxy mission plans: probe -> target chains with build-out phases.
-- FK order: missions (designs, worlds from earlier files), then phases.

create table public.meygalaxy_missions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  design_id uuid not null references public.meygalaxy_designs (id) on delete restrict,
  world_id uuid not null references public.meygalaxy_worlds (id) on delete restrict,
  status text not null default 'planning' check (status in ('planning', 'ready', 'archived')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meygalaxy_mission_phases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  mission_id uuid not null references public.meygalaxy_missions (id) on delete cascade,
  seq int not null check (seq >= 1),
  phase text not null check (phase in (
    'transit', 'anchor', 'mine', 'refine', 'replicate', 'seed')),
  label text not null default '',
  duration_ticks int not null default 1 check (duration_ticks >= 1),
  notes text not null default '',
  unique (mission_id, seq)
);

create index meygalaxy_missions_owner_idx on public.meygalaxy_missions (owner_id);
create index meygalaxy_phases_mission_idx on public.meygalaxy_mission_phases (mission_id);

alter table public.meygalaxy_missions enable row level security;
alter table public.meygalaxy_mission_phases enable row level security;

create policy meygalaxy_missions_owner on public.meygalaxy_missions
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy meygalaxy_phases_owner on public.meygalaxy_mission_phases
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
