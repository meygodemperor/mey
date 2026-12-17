-- MeySaviour core: profiles, incidents, GDACS candidates.
-- Public read of incidents; coordinator triage writes via /api routes.
-- Anon insert on incidents is limited to status='reported' (public report
-- form door); candidates are coordinator-read only until accepted.

create table public.meysaviour_profiles (
  user_id uuid primary key,
  role text not null check (role in ('coordinator', 'responder')),
  display_name text not null default '',
  home_base text not null default '',
  created_at timestamptz not null default now()
);

create table public.meysaviour_incidents (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default 'INC-' || upper(substr(gen_random_uuid()::text, 1, 6)),
  title text not null,
  kind text not null check (kind in ('flood', 'storm', 'fire', 'earthquake', 'medical', 'shelter', 'heat', 'other')),
  status text not null default 'reported'
    check (status in ('reported', 'triaged', 'active', 'contained', 'closed')),
  severity int not null default 2 check (severity between 1 and 5),
  area_name text not null default '',
  lat numeric(9, 6),
  lng numeric(9, 6),
  summary text not null default '',
  needs_summary text not null default '',
  people_affected int not null default 0 check (people_affected >= 0),
  source text not null check (source in ('public', 'coordinator', 'gdacs')),
  source_ref text not null default '',
  client_report_id uuid unique,
  reported_by uuid,
  reporter_label text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meysaviour_incidents_status_idx on public.meysaviour_incidents (status, created_at desc);

create table public.meysaviour_gdacs_candidates (
  id uuid primary key default gen_random_uuid(),
  guid text not null unique,
  event_type text not null default '',
  alert_level text not null default '' check (alert_level in ('', 'Green', 'Orange', 'Red')),
  title text not null default '',
  description text not null default '',
  area_name text not null default '',
  lat numeric(9, 6),
  lng numeric(9, 6),
  country text not null default '',
  event_at timestamptz,
  link text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  accepted_incident_id uuid references public.meysaviour_incidents (id) on delete set null,
  created_at timestamptz not null default now()
);
create index meysaviour_candidates_status_idx on public.meysaviour_gdacs_candidates (status, event_at desc);

alter table public.meysaviour_profiles enable row level security;
alter table public.meysaviour_incidents enable row level security;
alter table public.meysaviour_gdacs_candidates enable row level security;
