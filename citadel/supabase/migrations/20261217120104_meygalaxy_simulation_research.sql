-- MeyGalaxy simulation ticks + research log.
-- Simulations are deterministic user-driven runs: outputs are a pure
-- function of the stored inputs (design budgets + world params + tick),
-- so a replay upserts the identical row. NEVER real telemetry.
-- FK order: simulations (missions/designs/worlds), research (standalone).

create table public.meygalaxy_simulations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  mission_id uuid references public.meygalaxy_missions (id) on delete set null,
  design_id uuid not null references public.meygalaxy_designs (id) on delete restrict,
  world_id uuid not null references public.meygalaxy_worlds (id) on delete restrict,
  tick_no int not null check (tick_no >= 1),
  run_key text not null,
  inputs jsonb not null,
  outputs jsonb not null,
  created_at timestamptz not null default now(),
  unique (owner_id, run_key)
);

create table public.meygalaxy_research (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text not null default '',
  tag text not null default 'note' check (tag in (
    'note', 'finding', 'design', 'simulation', 'world', 'question')),
  created_at timestamptz not null default now()
);

create index meygalaxy_sims_owner_idx on public.meygalaxy_simulations (owner_id);
create index meygalaxy_sims_mission_idx on public.meygalaxy_simulations (mission_id);
create index meygalaxy_research_created_idx on public.meygalaxy_research (created_at desc);

alter table public.meygalaxy_simulations enable row level security;
alter table public.meygalaxy_research enable row level security;

-- simulations: owner-scoped, append/replay only (no delete policy).
create policy meygalaxy_sims_select on public.meygalaxy_simulations
  for select to authenticated using (owner_id = (select auth.uid()));
create policy meygalaxy_sims_insert on public.meygalaxy_simulations
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy meygalaxy_sims_update on public.meygalaxy_simulations
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- research: readable by any signed-in seat, writable by its author.
create policy meygalaxy_research_select on public.meygalaxy_research
  for select to authenticated using ((select auth.uid()) is not null);
create policy meygalaxy_research_insert on public.meygalaxy_research
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy meygalaxy_research_update on public.meygalaxy_research
  for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy meygalaxy_research_delete on public.meygalaxy_research
  for delete to authenticated using (author_id = (select auth.uid()));

comment on table public.meygalaxy_simulations is
  'Deterministic simulation ticks. inputs/outputs JSONB; outputs = pure function of inputs. Labelled simulation everywhere in UI, never telemetry.';
