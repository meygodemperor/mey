-- meymatrix imports + sessions — headset/export uploads and the
-- metric rows parsed from them (or logged by hand / offline sync).
-- client_session_id is the idempotency key: imported rows derive it
-- from file+row, manual/offline rows carry a client-generated uuid,
-- so re-imports and retried syncs never double-count.

create table public.meymatrix_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meymatrix_profiles (id) on delete cascade,
  file_name text not null,
  format text not null default 'unknown' check (format in ('csv', 'json', 'unknown')),
  status text not null default 'queued'
    check (status in ('queued', 'parsing', 'done', 'failed')),
  rows_total int not null default 0,
  rows_ok int not null default 0,
  rows_skipped int not null default 0,
  error text,
  storage_path text,
  created_at timestamptz not null default now(),
  parsed_at timestamptz
);

create table public.meymatrix_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meymatrix_profiles (id) on delete cascade,
  import_id uuid references public.meymatrix_imports (id) on delete set null,
  client_session_id text,
  scenario_slug text not null,
  skill_id uuid references public.meymatrix_skills (id) on delete set null,
  duration_sec int check (duration_sec is null or duration_sec >= 0),
  score numeric(5, 2) check (score is null or (score >= 0 and score <= 100)),
  heart_rate_avg int check (heart_rate_avg is null or heart_rate_avg between 30 and 220),
  heart_rate_max int check (heart_rate_max is null or heart_rate_max between 30 and 240),
  attempts int not null default 1 check (attempts >= 1),
  source text not null default 'manual' check (source in ('import', 'manual', 'seed')),
  played_at timestamptz not null default now(),
  raw jsonb,
  created_at timestamptz not null default now()
);

create unique index meymatrix_sessions_client_key
  on public.meymatrix_sessions (user_id, client_session_id)
  where client_session_id is not null;
create index meymatrix_sessions_user_idx
  on public.meymatrix_sessions (user_id, played_at desc);
create index meymatrix_sessions_scenario_idx
  on public.meymatrix_sessions (user_id, scenario_slug, played_at);
