-- MeySuperpower migration — learning engine tables.
-- enrolments/attempts/per-exercise spaced reviews/certificates + the
-- certificate bucket + realtime for the cohort activity feed.
-- Applied via Supabase MCP apply_migration under the matching name.
-- attempts.id IS the client attempt id: an offline outbox retry can
-- never double-count (idempotent by primary key).

create table public.meysuperpower_enrolments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meysuperpower_profiles (id) on delete cascade,
  course_id text not null references public.meysuperpower_courses (id) on delete cascade,
  cohort_id uuid references public.meysuperpower_cohorts (id) on delete set null,
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index meysuperpower_enrolments_user_idx
  on public.meysuperpower_enrolments (user_id, enrolled_at desc);

create table public.meysuperpower_attempts (
  id uuid primary key,
  user_id uuid not null references public.meysuperpower_profiles (id) on delete cascade,
  exercise_id uuid not null references public.meysuperpower_exercises (id) on delete cascade,
  lesson_id text not null references public.meysuperpower_lessons (id) on delete cascade,
  course_id text not null references public.meysuperpower_courses (id) on delete cascade,
  answer jsonb not null default '{}'::jsonb,
  correct boolean not null,
  score numeric(4,3) not null default 0 check (score >= 0 and score <= 1),
  xp_awarded int not null default 0,
  hints_used int not null default 0,
  time_ms int not null default 0,
  created_at timestamptz not null default now()
);
create index meysuperpower_attempts_user_created_idx
  on public.meysuperpower_attempts (user_id, created_at desc);

-- Spaced-revisit queue, per exercise (the academy drill ladder lives in
-- meysuperpower_apply_attempt): correct answers climb the ladder, a
-- miss resets the exercise to a near revisit.
create table public.meysuperpower_reviews (
  user_id uuid not null references public.meysuperpower_profiles (id) on delete cascade,
  exercise_id uuid not null references public.meysuperpower_exercises (id) on delete cascade,
  ease numeric(6,3) not null default 2.5,
  interval_days numeric(8,2) not null default 0,
  repetitions int not null default 0,
  due_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);
create index meysuperpower_reviews_due_idx
  on public.meysuperpower_reviews (user_id, due_at);

create table public.meysuperpower_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meysuperpower_profiles (id) on delete cascade,
  course_id text not null references public.meysuperpower_courses (id) on delete cascade,
  code text not null unique,
  storage_path text not null,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

insert into storage.buckets (id, name, public)
values ('meysuperpower-certificates', 'meysuperpower-certificates', true)
on conflict (id) do nothing;

alter publication supabase_realtime add table public.meysuperpower_enrolments;
alter publication supabase_realtime add table public.meysuperpower_attempts;
