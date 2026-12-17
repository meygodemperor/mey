-- meymatrix assessments + enrolments.
-- Assessments are the manual half of skill progression (self or
-- coach, level 1-6); derived session evidence is computed in app
-- code from meymatrix_sessions. Enrolments track programme start
-- and the trainee's current stage.

create table public.meymatrix_assessments (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.meymatrix_profiles (id) on delete cascade,
  assessor_id uuid references public.meymatrix_profiles (id) on delete set null,
  skill_id uuid not null references public.meymatrix_skills (id) on delete cascade,
  level int not null check (level between 1 and 6),
  note text not null default '',
  created_at timestamptz not null default now()
);

create index meymatrix_assessments_trainee_idx
  on public.meymatrix_assessments (trainee_id, created_at desc);

create table public.meymatrix_enrolments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meymatrix_profiles (id) on delete cascade,
  programme_id uuid not null
    references public.meymatrix_programmes (id) on delete cascade,
  current_stage_id uuid
    references public.meymatrix_programme_stages (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, programme_id)
);
