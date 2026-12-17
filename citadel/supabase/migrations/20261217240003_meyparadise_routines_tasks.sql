-- meyparadise routines engine + tasks.
-- FK order: homes/devices <- routines <- routine_runs/tasks.
-- A routine is a visible deterministic rule: when a user-logged
-- reading for the trigger device crosses the threshold, the engine
-- records a run and creates the action task. Nothing fires silently.

create table if not exists public.meyparadise_routines (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  name text not null,
  description text not null default '' check (length(description) <= 500),
  trigger_device_id uuid references public.meyparadise_devices (id) on delete set null,
  metric text not null default '' check (length(metric) <= 40),
  operator text not null default '>' check (operator in ('>', '>=', '<', '<=', '=')),
  threshold numeric not null default 0,
  action_text text not null check (length(action_text) between 3 and 300),
  enabled boolean not null default true,
  created_by uuid references public.meyparadise_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.meyparadise_routines is
  'Deterministic visible rules: trigger device + operator + threshold -> action task. Evaluated in the readings route handler.';
create index if not exists meyparadise_routines_home_idx
  on public.meyparadise_routines (home_id, enabled);

create table if not exists public.meyparadise_routine_runs (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  routine_id uuid not null references public.meyparadise_routines (id) on delete cascade,
  reading_id uuid references public.meyparadise_readings (id) on delete set null,
  fired_value numeric,
  outcome text not null default '' check (length(outcome) <= 300),
  created_at timestamptz not null default now()
);
comment on table public.meyparadise_routine_runs is
  'Run history: one row per firing, naming the reading value that crossed the threshold.';
create index if not exists meyparadise_routine_runs_home_idx
  on public.meyparadise_routine_runs (home_id, created_at desc);

create table if not exists public.meyparadise_tasks (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  routine_id uuid references public.meyparadise_routines (id) on delete set null,
  title text not null check (length(title) between 3 and 300),
  detail text not null default '' check (length(detail) <= 500),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
comment on table public.meyparadise_tasks is
  'Action checklist created by routine firings (or by hand). Mirrored offline; toggles flush through the tasks route.';
create index if not exists meyparadise_tasks_home_idx
  on public.meyparadise_tasks (home_id, status, created_at desc);
