-- MeySuperpower migration — core catalogue graph + people.
-- cohorts/profiles/courses/modules/lessons/steps/exercises + demo seats.
-- Applied via Supabase MCP apply_migration under the matching name.
-- FK order: cohorts -> profiles -> courses -> modules -> lessons ->
-- steps -> exercises. Demo identities are fixed UUIDs (per-app prefix
-- 5e57…); matching auth users are created by meysuperpower/scripts/seed-auth.mjs.
-- answer_data on exercises is server-only (column grants in the RLS file).

create table public.meysuperpower_cohorts (
  id uuid primary key,
  name text not null,
  instructor_id uuid,
  created_at timestamptz not null default now()
);

create table public.meysuperpower_profiles (
  id uuid primary key,
  display_name text not null,
  role text not null check (role in ('student', 'instructor')),
  cohort_id uuid references public.meysuperpower_cohorts (id) on delete set null,
  mentor_id uuid references public.meysuperpower_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.meysuperpower_cohorts
  add constraint meysuperpower_cohorts_instructor_fk
  foreign key (instructor_id) references public.meysuperpower_profiles (id) on delete set null;

insert into public.meysuperpower_cohorts (id, name) values
  ('5e57c330-5e57-4e57-8e57-5e57c3300003', 'Founding Cohort');

insert into public.meysuperpower_profiles (id, display_name, role, cohort_id, mentor_id) values
  ('5e57a220-5e57-4e57-8e57-5e57a2200002', 'Iris Instructor', 'instructor',
   '5e57c330-5e57-4e57-8e57-5e57c3300003', null),
  ('5e57a110-5e57-4e57-8e57-5e57a1100001', 'Sam Student', 'student',
   '5e57c330-5e57-4e57-8e57-5e57c3300003', '5e57a220-5e57-4e57-8e57-5e57a2200002');
update public.meysuperpower_cohorts set instructor_id = '5e57a220-5e57-4e57-8e57-5e57a2200002'
 where id = '5e57c330-5e57-4e57-8e57-5e57c3300003';

create table public.meysuperpower_courses (
  id text primary key,
  title text not null,
  blurb text not null default '',
  level text not null default 'Foundation',
  instructor_id uuid references public.meysuperpower_profiles (id) on delete set null,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.meysuperpower_modules (
  id text primary key,
  course_id text not null references public.meysuperpower_courses (id) on delete cascade,
  title text not null,
  sort int not null default 0
);
create table public.meysuperpower_lessons (
  id text primary key,
  module_id text not null references public.meysuperpower_modules (id) on delete cascade,
  course_id text not null references public.meysuperpower_courses (id) on delete cascade,
  title text not null,
  summary text not null default '',
  sort int not null default 0
);
create table public.meysuperpower_lesson_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.meysuperpower_lessons (id) on delete cascade,
  sort int not null default 0,
  kind text not null check (kind in ('reading')),
  title text not null,
  body text not null
);
create table public.meysuperpower_exercises (
  id uuid primary key,
  lesson_id text not null references public.meysuperpower_lessons (id) on delete cascade,
  kind text not null check (kind in ('mcq', 'numeric', 'matching')),
  prompt text not null,
  prompt_data jsonb not null default '{}'::jsonb,
  answer_data jsonb not null default '{}'::jsonb,
  hint text not null default '',
  sort int not null default 0
);
create index meysuperpower_exercises_lesson_idx
  on public.meysuperpower_exercises (lesson_id, sort);
