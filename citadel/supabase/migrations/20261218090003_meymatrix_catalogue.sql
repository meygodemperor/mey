-- meymatrix skills / scenarios / equipment — authored catalogue.
-- Skills are the progression axes; scenarios link to the skills they
-- train; equipment is the library list. Stage scenario_slug gains
-- its FK to scenarios.slug here (schema order: after scenarios).

create table public.meymatrix_skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  blurb text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.meymatrix_scenarios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  kind text not null default 'range'
    check (kind in ('regulation', 'range', 'navigation', 'rescue', 'assessment')),
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  blurb text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.meymatrix_scenario_skills (
  scenario_id uuid not null
    references public.meymatrix_scenarios (id) on delete cascade,
  skill_id uuid not null references public.meymatrix_skills (id) on delete cascade,
  primary key (scenario_id, skill_id)
);

create table public.meymatrix_equipment (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  kind text not null default 'accessory'
    check (kind in ('headset', 'controller', 'haptics', 'biometric', 'accessory')),
  notes text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.meymatrix_programme_stages
  add constraint meymatrix_stage_scenario_fk
  foreign key (scenario_slug)
  references public.meymatrix_scenarios (slug) on delete restrict;
