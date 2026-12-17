-- meymatrix_profiles — MeyMatrix (VR training OS) accounts.
-- One row per auth user; role trainee|coach. A trainee's coach_id
-- points at their coach profile (coach seats read their trainees).
-- FK order: profiles first — every user-owned table references it.

create table public.meymatrix_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null default 'trainee' check (role in ('trainee', 'coach')),
  coach_id uuid references public.meymatrix_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.meymatrix_profiles is
  'MeyMatrix accounts: trainees and coaches on the shared Mey project.';
