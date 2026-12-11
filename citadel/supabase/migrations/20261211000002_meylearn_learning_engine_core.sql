-- MeyLearn migration — curriculum graph core.
-- cohorts/profiles/curriculum tables + maths path structure
-- Applied via Supabase MCP apply_migration under the matching name.

-- MeyLearn learning engine — curriculum graph, attempts, mastery, SM-2
-- reviews, points ledger, certificates. Seeds ride this migration in FK
-- order: cohorts -> profiles -> subjects -> courses -> units -> skills ->
-- prereqs -> lessons -> steps -> exercises -> demo attempts (applied
-- through meylearn_apply_attempt so mastery/reviews/XP derive exactly
-- as live attempts do) -> discussions.
-- Demo identities are fixed UUIDs; the matching auth users are created
-- by script (meylearn/scripts/seed-auth.mjs) with the same ids.

-- ---------------------------------------------------------------- cohorts
create table public.meylearn_cohorts (
  id uuid primary key,
  name text not null,
  mentor_id uuid,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- profiles
create table public.meylearn_profiles (
  id uuid primary key,
  display_name text not null,
  role text not null check (role in ('learner', 'mentor')),
  cohort_id uuid references public.meylearn_cohorts (id) on delete set null,
  mentor_id uuid references public.meylearn_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.meylearn_cohorts
  add constraint meylearn_cohorts_mentor_fk
  foreign key (mentor_id) references public.meylearn_profiles (id) on delete set null;

insert into public.meylearn_cohorts (id, name) values
  ('33333333-3333-4333-8333-333333333333', 'Morning Cohort');

insert into public.meylearn_profiles (id, display_name, role, cohort_id, mentor_id) values
  ('22222222-2222-4222-8222-222222222222', 'Maren Mentor', 'mentor',
   '33333333-3333-4333-8333-333333333333', null),
  ('11111111-1111-4111-8111-111111111111', 'Demo Learner', 'learner',
   '33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222');
update public.meylearn_cohorts set mentor_id = '22222222-2222-4222-8222-222222222222'
 where id = '33333333-3333-4333-8333-333333333333';

-- ---------------------------------------------------------------- curriculum
create table public.meylearn_subjects (
  id text primary key,
  title text not null,
  blurb text not null default '',
  sort int not null default 0
);
create table public.meylearn_courses (
  id text primary key,
  subject_id text not null references public.meylearn_subjects (id),
  title text not null,
  blurb text not null default '',
  sort int not null default 0
);
create table public.meylearn_units (
  id text primary key,
  course_id text not null references public.meylearn_courses (id) on delete cascade,
  title text not null,
  sort int not null default 0
);
create table public.meylearn_skills (
  id text primary key,
  unit_id text not null references public.meylearn_units (id) on delete cascade,
  course_id text not null references public.meylearn_courses (id) on delete cascade,
  title text not null,
  blurb text not null default '',
  sort int not null default 0
);
create table public.meylearn_skill_prereqs (
  skill_id text not null references public.meylearn_skills (id) on delete cascade,
  prereq_skill_id text not null references public.meylearn_skills (id) on delete cascade,
  primary key (skill_id, prereq_skill_id),
  check (skill_id <> prereq_skill_id)
);
create table public.meylearn_lessons (
  id text primary key,
  unit_id text not null references public.meylearn_units (id) on delete cascade,
  skill_id text not null references public.meylearn_skills (id) on delete cascade,
  title text not null,
  summary text not null default '',
  sort int not null default 0
);
create table public.meylearn_lesson_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.meylearn_lessons (id) on delete cascade,
  sort int not null default 0,
  kind text not null check (kind in ('reading')),
  title text not null,
  body text not null
);
-- prompt_data is client-safe; answer_data is server-only (column grants
-- below exclude it from anon/authenticated selects).
create table public.meylearn_exercises (
  id uuid primary key,
  lesson_id text not null references public.meylearn_lessons (id) on delete cascade,
  skill_id text not null references public.meylearn_skills (id) on delete cascade,
  kind text not null check (kind in ('mcq', 'numeric', 'matching', 'slider')),
  prompt text not null,
  prompt_data jsonb not null default '{}'::jsonb,
  answer_data jsonb not null default '{}'::jsonb,
  hint text not null default '',
  sort int not null default 0
);

insert into public.meylearn_subjects (id, title, blurb, sort) values
  ('mathematics', 'Mathematics', 'Number sense, from first fractions to fluent percentages.', 1);
insert into public.meylearn_courses (id, subject_id, title, blurb, sort) values
  ('fractions-decimals-percentages', 'mathematics',
   'Fractions, Decimals & Percentages',
   'One path in three units: understand fractions, read and add decimals, then work fluently with percentages.', 1);
insert into public.meylearn_units (id, course_id, title, sort) values
  ('unit-fractions', 'fractions-decimals-percentages', 'Fractions', 1),
  ('unit-decimals', 'fractions-decimals-percentages', 'Decimals', 2),
  ('unit-percentages', 'fractions-decimals-percentages', 'Percentages', 3);

insert into public.meylearn_skills (id, unit_id, course_id, title, blurb, sort) values
  ('fraction-meaning', 'unit-fractions', 'fractions-decimals-percentages', 'What a fraction means', 'Parts of a whole, numerators and denominators.', 1),
  ('fraction-of-quantity', 'unit-fractions', 'fractions-decimals-percentages', 'Fractions of amounts', 'Find a part of a number.', 2),
  ('equivalent-fractions', 'unit-fractions', 'fractions-decimals-percentages', 'Equivalent fractions', 'Same value, different-looking fractions.', 3),
  ('compare-fractions', 'unit-fractions', 'fractions-decimals-percentages', 'Comparing fractions', 'Which fraction is bigger, and by how much.', 4),
  ('decimal-place-value', 'unit-decimals', 'fractions-decimals-percentages', 'Decimal place value', 'Tenths, hundredths and thousandths.', 1),
  ('fraction-to-decimal', 'unit-decimals', 'fractions-decimals-percentages', 'Fractions as decimals', 'Turn a fraction into a decimal.', 2),
  ('add-decimals', 'unit-decimals', 'fractions-decimals-percentages', 'Adding decimals', 'Line up the decimal points and add.', 3),
  ('percent-of-quantity', 'unit-percentages', 'fractions-decimals-percentages', 'Percentages of amounts', 'Find a percentage of a number.', 1),
  ('percent-conversions', 'unit-percentages', 'fractions-decimals-percentages', 'Percent, decimal & fraction', 'Move between the three forms.', 2);

insert into public.meylearn_skill_prereqs (skill_id, prereq_skill_id) values
  ('fraction-of-quantity', 'fraction-meaning'),
  ('equivalent-fractions', 'fraction-meaning'),
  ('compare-fractions', 'equivalent-fractions'),
  ('decimal-place-value', 'fraction-meaning'),
  ('fraction-to-decimal', 'decimal-place-value'),
  ('fraction-to-decimal', 'equivalent-fractions'),
  ('add-decimals', 'decimal-place-value'),
  ('percent-of-quantity', 'fraction-of-quantity'),
  ('percent-of-quantity', 'fraction-to-decimal'),
  ('percent-conversions', 'fraction-to-decimal');

insert into public.meylearn_lessons (id, unit_id, skill_id, title, summary, sort) values
  ('lesson-fraction-meaning', 'unit-fractions', 'fraction-meaning', 'What a fraction means', 'A fraction names equal parts of one whole.', 1),
  ('lesson-fraction-of-quantity', 'unit-fractions', 'fraction-of-quantity', 'Fractions of amounts', 'Use the denominator to share, the numerator to count.', 2),
  ('lesson-equivalent-fractions', 'unit-fractions', 'equivalent-fractions', 'Equivalent fractions', 'Multiply top and bottom by the same number.', 3),
  ('lesson-compare-fractions', 'unit-fractions', 'compare-fractions', 'Comparing fractions', 'Same denominator, easy. Different denominators, convert.', 4),
  ('lesson-decimal-place-value', 'unit-decimals', 'decimal-place-value', 'Decimal place value', 'Each place to the right is ten times smaller.', 1),
  ('lesson-fraction-to-decimal', 'unit-decimals', 'fraction-to-decimal', 'Fractions as decimals', 'Divide the numerator by the denominator.', 2),
  ('lesson-add-decimals', 'unit-decimals', 'add-decimals', 'Adding decimals', 'Align the points, then add like whole numbers.', 3),
  ('lesson-percent-of-quantity', 'unit-percentages', 'percent-of-quantity', 'Percentages of amounts', 'Percent means per hundred — scale the amount.', 1),
  ('lesson-percent-conversions', 'unit-percentages', 'percent-conversions', 'Percent, decimal & fraction', 'Three costumes for the same number.', 2);

