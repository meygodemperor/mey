-- MeySingularity core (FK root): lab profiles + experiment log.
-- FK order: profiles (auth.users) -> experiments -> experiment_runs.
-- RLS: lab members (authenticated) read/write; runs are append-only
-- (insert policy only, no update/delete policy exists). Anon: nothing here.

create table public.meysingularity_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'researcher' check (role in ('researcher', 'reviewer')),
  display_name text not null default '',
  created_at timestamptz not null default now()
);

create table public.meysingularity_experiments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  hypothesis text not null default '',
  protocol text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'running', 'complete', 'archived')),
  created_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meysingularity_experiment_runs (
  id uuid primary key default gen_random_uuid(),
  experiment_id uuid not null references public.meysingularity_experiments (id) on delete cascade,
  run_note text not null default '',
  result text not null default '',
  outcome text check (outcome in ('met', 'missed', 'inconclusive')),
  recorded_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  recorded_at timestamptz not null default now()
);

create index meysingularity_experiments_created_by_idx
  on public.meysingularity_experiments (created_by);
create index meysingularity_experiment_runs_experiment_idx
  on public.meysingularity_experiment_runs (experiment_id, recorded_at);

alter table public.meysingularity_profiles enable row level security;
alter table public.meysingularity_experiments enable row level security;
alter table public.meysingularity_experiment_runs enable row level security;

create policy meysingularity_profiles_select on public.meysingularity_profiles
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_profiles_insert on public.meysingularity_profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy meysingularity_profiles_update on public.meysingularity_profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy meysingularity_experiments_select on public.meysingularity_experiments
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_experiments_insert on public.meysingularity_experiments
  for insert to authenticated with check (created_by = (select auth.uid()));
create policy meysingularity_experiments_update on public.meysingularity_experiments
  for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));

-- append-only: select + insert for members; nobody can update or delete a run.
create policy meysingularity_runs_select on public.meysingularity_experiment_runs
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_runs_insert on public.meysingularity_experiment_runs
  for insert to authenticated with check (recorded_by = (select auth.uid()));
