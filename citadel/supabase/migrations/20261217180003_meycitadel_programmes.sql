-- meycitadel programmes: daily practice schedules per track, guest
-- enrolments, and per-item completions (the offline check-in target).
-- FK order: sanctuaries <- programmes <- items; profiles <- enrolments
-- <- completions; ledger.programme_id -> programmes (added here).
create table if not exists public.meycitadel_programmes (
  id uuid primary key default gen_random_uuid(),
  sanctuary_id uuid not null references public.meycitadel_sanctuaries (id) on delete cascade,
  track text not null,
  title text not null,
  description text not null default '',
  days int not null check (days > 0),
  level text not null default ''
);

create table if not exists public.meycitadel_programme_items (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.meycitadel_programmes (id) on delete cascade,
  kind text not null check (kind in ('sit', 'walk', 'silence', 'training', 'meal', 'rest', 'call')),
  title text not null,
  day_offset int not null default 0 check (day_offset >= 0),
  starts_minutes int not null default 360,
  minutes int not null default 45 check (minutes > 0),
  sort int not null default 0
);

create index if not exists meycitadel_programme_items_prog_idx
  on public.meycitadel_programme_items (programme_id, day_offset, starts_minutes);

create table if not exists public.meycitadel_enrolments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.meycitadel_profiles (id) on delete cascade,
  programme_id uuid not null references public.meycitadel_programmes (id) on delete cascade,
  started_on date not null default current_date,
  status text not null default 'active'
    check (status in ('active', 'completed', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (profile_id, programme_id)
);

create table if not exists public.meycitadel_practice_completions (
  id uuid primary key default gen_random_uuid(),
  enrolment_id uuid not null references public.meycitadel_enrolments (id) on delete cascade,
  item_id uuid not null references public.meycitadel_programme_items (id) on delete cascade,
  done_on date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (enrolment_id, item_id, done_on)
);

alter table public.meycitadel_ledger_entries
  drop constraint if exists meycitadel_ledger_programme_fk;
alter table public.meycitadel_ledger_entries
  add constraint meycitadel_ledger_programme_fk
  foreign key (programme_id) references public.meycitadel_programmes (id) on delete set null;
