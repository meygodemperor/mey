-- meymatrix_programmes + stages — authored training programmes.
-- Authored catalogue (public read, seeded in 20261218090007).
-- Stages carry the scenario slug they train on and the score a
-- trainee must beat (best imported/manual score) to clear the stage.

create table public.meymatrix_programmes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  blurb text not null default '',
  level text not null default 'foundation'
    check (level in ('foundation', 'intermediate', 'advanced')),
  sort int not null default 0,
  is_starter boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.meymatrix_programme_stages (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null
    references public.meymatrix_programmes (id) on delete cascade,
  title text not null,
  objective text not null default '',
  scenario_slug text not null,
  target_score int not null check (target_score between 0 and 100),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (programme_id, sort)
);

create index meymatrix_stages_programme_idx
  on public.meymatrix_programme_stages (programme_id, sort);
