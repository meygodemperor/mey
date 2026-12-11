-- ============================================================================
-- Migration: meyvanguard_academy_player
-- Purpose:   Real course player — lesson steps per module, server-graded
--            quizzes (answers in a service-only table, never shipped to
--            the client), extended per-hero progress (steps viewed,
--            attempts, best score, spaced-revisit queue 1/3/7/16d), and
--            track certificates minted as files with verifiable codes.
-- Notes:     A module completes ONLY when every step is viewed AND the
--            quiz passes >= 70% (graded in the route with the service
--            client). Certificate code verifies on /verify.
-- ============================================================================

create table public.meyvanguard_module_steps (
  id         uuid not null primary key default gen_random_uuid(),
  module_id  uuid not null references public.meyvanguard_modules (id) on delete cascade,
  sort_order integer not null default 0,
  title      text not null,
  body       text not null default '',
  unique (module_id, sort_order)
);
comment on table public.meyvanguard_module_steps is
  'Lesson steps — content blocks a hero must view before the quiz unlocks completion.';

create table public.meyvanguard_quiz_questions (
  id         uuid not null primary key default gen_random_uuid(),
  module_id  uuid not null references public.meyvanguard_modules (id) on delete cascade,
  sort_order integer not null default 0,
  prompt     text not null,
  choices    text[] not null check (cardinality(choices) between 2 and 6),
  unique (module_id, sort_order)
);
comment on table public.meyvanguard_quiz_questions is
  'Quiz questions (no answers here — see quiz_answers, service-only).';

create table public.meyvanguard_quiz_answers (
  question_id   uuid not null primary key references public.meyvanguard_quiz_questions (id) on delete cascade,
  correct_index integer not null check (correct_index >= 0)
);
comment on table public.meyvanguard_quiz_answers is
  'Server-only correct answers — RLS with no policies/grants for anon or authenticated; routes grade via service client.';

alter table public.meyvanguard_module_progress
  add column if not exists viewed_steps integer[] not null default '{}',
  add column if not exists quiz_attempts integer not null default 0 check (quiz_attempts >= 0),
  add column if not exists quiz_best integer not null default 0 check (quiz_best between 0 and 100),
  add column if not exists last_quiz_at timestamptz,
  add column if not exists next_review_at timestamptz,
  add column if not exists review_stage integer not null default 0 check (review_stage between 0 and 4);
comment on column public.meyvanguard_module_progress.next_review_at is
  'Spaced revisit queue — set on completion (stage 0=+1d, then 3/7/16d on re-pass).';

create table public.meyvanguard_certificates (
  id         uuid not null primary key default gen_random_uuid(),
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  code       text not null unique,
  track      text not null default 'MeyVanguard Academy — full track',
  file_path  text not null default '',
  issued_at  timestamptz not null default now()
);
comment on table public.meyvanguard_certificates is
  'Track certificates minted at 100% — SVG file in meyvanguard-certificates bucket, code verifiable on /verify.';

do $$
declare t text;
  pub text[] := array['meyvanguard_module_steps','meyvanguard_quiz_questions','meyvanguard_certificates'];
begin
  foreach t in array pub loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
end $$;
alter table public.meyvanguard_quiz_answers enable row level security;
revoke all on table public.meyvanguard_quiz_answers from anon, authenticated;
grant insert, update on table public.meyvanguard_certificates to authenticated;
create policy meyvanguard_certificates_own_insert on public.meyvanguard_certificates
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_certificates.hero_id and h.user_id = (select auth.uid())));
revoke insert on public.meyvanguard_certificates from authenticated;
