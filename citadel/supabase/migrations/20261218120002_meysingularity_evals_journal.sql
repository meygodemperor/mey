-- MeySingularity evals + journal (FK order: profiles -> eval_sets ->
-- eval_questions -> eval_scores; profiles -> journal_turns).
-- Every score is attributed: scored_by is NOT NULL and insert-checked
-- against auth.uid(). Trends are derived in app code from these rows,
-- never stored. Scores and turns are insert-only (append-only evidence).

create table public.meysingularity_eval_sets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  created_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.meysingularity_eval_questions (
  id uuid primary key default gen_random_uuid(),
  eval_set_id uuid not null references public.meysingularity_eval_sets (id) on delete cascade,
  prompt text not null,
  criterion text not null default '',
  scale_max int not null default 5 check (scale_max between 1 and 10),
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.meysingularity_eval_scores (
  id uuid primary key default gen_random_uuid(),
  eval_set_id uuid not null references public.meysingularity_eval_sets (id) on delete cascade,
  question_id uuid not null references public.meysingularity_eval_questions (id) on delete cascade,
  score numeric not null check (score >= 0),
  round int not null default 1 check (round >= 1),
  note text not null default '',
  scored_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  scored_at timestamptz not null default now()
);

create table public.meysingularity_journal_turns (
  id uuid primary key default gen_random_uuid(),
  session_title text not null default '',
  speaker text not null check (speaker in ('user', 'assistant')),
  body text not null,
  virtue_tags text[] not null default '{}',
  charter_ref text not null default '',
  recorded_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index meysingularity_eval_questions_set_idx
  on public.meysingularity_eval_questions (eval_set_id, position);
create index meysingularity_eval_scores_set_round_idx
  on public.meysingularity_eval_scores (eval_set_id, round, scored_at);
create index meysingularity_journal_turns_recorded_idx
  on public.meysingularity_journal_turns (recorded_at desc);

alter table public.meysingularity_eval_sets enable row level security;
alter table public.meysingularity_eval_questions enable row level security;
alter table public.meysingularity_eval_scores enable row level security;
alter table public.meysingularity_journal_turns enable row level security;

create policy meysingularity_eval_sets_select on public.meysingularity_eval_sets
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_eval_sets_insert on public.meysingularity_eval_sets
  for insert to authenticated with check (created_by = (select auth.uid()));

create policy meysingularity_eval_questions_select on public.meysingularity_eval_questions
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_eval_questions_insert on public.meysingularity_eval_questions
  for insert to authenticated
  with check (exists (
    select 1 from public.meysingularity_eval_sets s
    where s.id = eval_set_id and s.created_by = (select auth.uid())
  ));

create policy meysingularity_eval_scores_select on public.meysingularity_eval_scores
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_eval_scores_insert on public.meysingularity_eval_scores
  for insert to authenticated with check (scored_by = (select auth.uid()));

create policy meysingularity_journal_select on public.meysingularity_journal_turns
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_journal_insert on public.meysingularity_journal_turns
  for insert to authenticated with check (recorded_by = (select auth.uid()));
