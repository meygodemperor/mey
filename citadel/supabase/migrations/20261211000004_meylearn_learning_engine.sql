-- MeyLearn migration — learning engine.
-- attempts/mastery/SM-2 reviews/ledger/certificates/discussions + grading function
-- Applied via Supabase MCP apply_migration under the matching name.

-- ---------------------------------------------------------------- learner state
create table public.meylearn_attempts (
  id uuid primary key default gen_random_uuid(),
  client_attempt_id uuid not null unique,
  user_id uuid not null references public.meylearn_profiles (id) on delete cascade,
  exercise_id uuid not null references public.meylearn_exercises (id) on delete cascade,
  skill_id text not null references public.meylearn_skills (id) on delete cascade,
  answer jsonb not null default '{}'::jsonb,
  correct boolean not null,
  hints_used int not null default 0,
  time_ms int not null default 0,
  rapid_guess boolean not null default false,
  flagged boolean not null default false,
  flag_reason text,
  xp_awarded int not null default 0,
  created_at timestamptz not null default now()
);
create index meylearn_attempts_user_created_idx
  on public.meylearn_attempts (user_id, created_at desc);

create table public.meylearn_mastery (
  user_id uuid not null references public.meylearn_profiles (id) on delete cascade,
  skill_id text not null references public.meylearn_skills (id) on delete cascade,
  score numeric(6,4) not null default 0 check (score >= 0 and score <= 1),
  attempts_count int not null default 0,
  correct_count int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table public.meylearn_reviews (
  user_id uuid not null references public.meylearn_profiles (id) on delete cascade,
  skill_id text not null references public.meylearn_skills (id) on delete cascade,
  ease numeric(6,3) not null default 2.5,
  interval_days int not null default 0,
  repetitions int not null default 0,
  due_at timestamptz,
  last_grade int,
  updated_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table public.meylearn_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meylearn_profiles (id) on delete cascade,
  delta int not null,
  reason text not null,
  ref_type text,
  ref_id text,
  client_key uuid unique,
  created_at timestamptz not null default now()
);
create index meylearn_ledger_user_idx on public.meylearn_points_ledger (user_id, created_at);

create table public.meylearn_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.meylearn_profiles (id) on delete cascade,
  course_id text not null references public.meylearn_courses (id) on delete cascade,
  code text not null unique,
  storage_path text not null,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create table public.meylearn_discussions (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.meylearn_lessons (id) on delete cascade,
  author_id uuid not null references public.meylearn_profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index meylearn_discussions_lesson_idx
  on public.meylearn_discussions (lesson_id, created_at);

insert into storage.buckets (id, name, public)
values ('meylearn-certificates', 'meylearn-certificates', true)
on conflict (id) do nothing;

alter publication supabase_realtime add table public.meylearn_discussions;

-- ---------------------------------------------------------------- grading + SM-2 + mastery + XP (one server-side function)
create or replace function public.meylearn_apply_attempt(
  p_user uuid,
  p_client_attempt_id uuid,
  p_exercise_id uuid,
  p_answer jsonb,
  p_hints int default 0,
  p_time_ms int default 0
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ex record;
  ans jsonb;
  v_correct boolean := false;
  v_flagged boolean := false;
  v_reason text := null;
  v_rapid boolean := false;
  v_xp int;
  v_score numeric;
  v_att record;
  v_grade int;
  v_ease numeric;
  v_interval int;
  v_reps int;
  v_prev record;
  v_due timestamptz;
begin
  -- Idempotency: a retried sync of the same client attempt is a no-op.
  select * into v_att from public.meylearn_attempts where client_attempt_id = p_client_attempt_id;
  if found then
    return jsonb_build_object(
      'duplicate', true, 'correct', v_att.correct, 'flagged', v_att.flagged,
      'flag_reason', v_att.flag_reason, 'xp_awarded', v_att.xp_awarded,
      'skill_id', v_att.skill_id,
      'mastery_score', (select score from public.meylearn_mastery
        where user_id = p_user and skill_id = v_att.skill_id),
      'review_due_at', (select due_at from public.meylearn_reviews
        where user_id = p_user and skill_id = v_att.skill_id));
  end if;

  select * into ex from public.meylearn_exercises where id = p_exercise_id;
  if not found then raise exception 'unknown exercise %', p_exercise_id; end if;
  ans := ex.answer_data;

  case ex.kind
    when 'mcq' then
      v_correct := coalesce((p_answer ->> 'choice')::int, -1) = coalesce((ans ->> 'correct')::int, -2);
    when 'numeric' then
      v_correct := p_answer ->> 'value' is not null and
        abs((p_answer ->> 'value')::numeric - (ans ->> 'target')::numeric)
          <= coalesce((ans ->> 'tolerance')::numeric, 0.01);
    when 'matching' then
      v_correct := p_answer -> 'pairs' is not null and (p_answer -> 'pairs') = (ans -> 'pairs');
    when 'slider' then
      v_correct := p_answer ->> 'value' is not null and
        abs((p_answer ->> 'value')::numeric - (ans ->> 'target')::numeric)
          <= coalesce((ans ->> 'tolerance')::numeric, 0.001);
    else
      v_correct := false;
  end case;

  -- Integrity signals.
  v_rapid := p_time_ms < 1200;
  if p_time_ms < 400 then
    v_flagged := true; v_reason := 'sub-second-answer';
  elsif v_rapid and v_correct then
    v_flagged := true; v_reason := 'rapid-guess';
  elsif p_hints >= 3 then
    v_flagged := true; v_reason := 'hint-heavy';
  end if;

  v_xp := case when v_correct and v_flagged then 3
               when v_correct then 10
               else 2 end;

  insert into public.meylearn_attempts
    (client_attempt_id, user_id, exercise_id, skill_id, answer, correct,
     hints_used, time_ms, rapid_guess, flagged, flag_reason, xp_awarded)
  values
    (p_client_attempt_id, p_user, ex.id, ex.skill_id, p_answer, v_correct,
     greatest(p_hints, 0), greatest(p_time_ms, 0), v_rapid, v_flagged, v_reason, v_xp);

  -- Mastery: derived from attempt history, server-side only.
  insert into public.meylearn_mastery (user_id, skill_id, score, attempts_count, correct_count)
  values (p_user, ex.skill_id,
    case when v_correct then
      least(1, (case when v_flagged then 0.35 * 0.3 else 0.35 end))
    else 0 end,
    1, case when v_correct then 1 else 0 end)
  on conflict (user_id, skill_id) do update set
    score = least(1, greatest(0, case
      when v_correct then public.meylearn_mastery.score
        + (1 - public.meylearn_mastery.score) * (case when v_flagged then 0.35 * 0.3 else 0.35 end)
      else public.meylearn_mastery.score * 0.72 end)),
    attempts_count = public.meylearn_mastery.attempts_count + 1,
    correct_count = public.meylearn_mastery.correct_count + (case when v_correct then 1 else 0 end),
    updated_at = now()
  returning score into v_score;

  -- SM-2 spaced repetition.
  select * into v_prev from public.meylearn_reviews
   where user_id = p_user and skill_id = ex.skill_id;
  v_ease := coalesce(v_prev.ease, 2.5);
  v_reps := coalesce(v_prev.repetitions, 0);
  v_grade := case
    when not v_correct then 1
    when v_flagged then 2
    when p_hints = 0 then 5
    when p_hints = 1 then 4
    else 3 end;
  if v_grade >= 3 then
    v_ease := greatest(1.3, v_ease + (0.1 - (5 - v_grade) * (0.08 + (5 - v_grade) * 0.02)));
    v_interval := case when v_reps = 0 then 1
                       when v_reps = 1 then 6
                       else greatest(1, round(coalesce(nullif(v_prev.interval_days, 0), 1) * v_ease)::int) end;
    v_reps := v_reps + 1;
  else
    v_ease := greatest(1.3, v_ease - 0.2);
    v_interval := 1;
    v_reps := 0;
  end if;
  v_due := now() + (v_interval || ' days')::interval;
  insert into public.meylearn_reviews
    (user_id, skill_id, ease, interval_days, repetitions, due_at, last_grade, updated_at)
  values (p_user, ex.skill_id, v_ease, v_interval, v_reps, v_due, v_grade, now())
  on conflict (user_id, skill_id) do update set
    ease = excluded.ease, interval_days = excluded.interval_days,
    repetitions = excluded.repetitions, due_at = excluded.due_at,
    last_grade = excluded.last_grade, updated_at = now();

  -- Append-only XP ledger.
  insert into public.meylearn_points_ledger (user_id, delta, reason, ref_type, ref_id, client_key)
  values (p_user, v_xp, case when v_correct then 'attempt-correct' else 'attempt-wrong' end,
          'attempt', p_client_attempt_id::text, p_client_attempt_id)
  on conflict (client_key) do nothing;

  return jsonb_build_object(
    'duplicate', false, 'correct', v_correct, 'flagged', v_flagged,
    'flag_reason', v_reason, 'xp_awarded', v_xp, 'skill_id', ex.skill_id,
    'mastery_score', v_score, 'mastered', v_score >= 0.8,
    'review_due_at', v_due, 'interval_days', v_interval, 'ease', v_ease,
    'grade', v_grade);
end $$;

create or replace function public.meylearn_course_complete(p_user uuid, p_course text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.meylearn_skills s
    where s.course_id = p_course
      and coalesce((select score from public.meylearn_mastery m
                    where m.user_id = p_user and m.skill_id = s.id), 0) < 0.8)
$$;

create or replace function public.meylearn_verify_certificate(p_code text)
returns table (course_title text, learner_name text, issued_at timestamptz, code text)
language sql stable security definer set search_path = public as $$
  select c.title, p.display_name, cert.issued_at, cert.code
  from public.meylearn_certificates cert
  join public.meylearn_courses c on c.id = cert.course_id
  join public.meylearn_profiles p on p.id = cert.user_id
  where cert.code = p_code
$$;

create or replace function public.meylearn_is_my_mentor(p_target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meylearn_profiles p
    where p.id = p_target and p.mentor_id = auth.uid())
$$;

create or replace function public.meylearn_i_mentor_cohort(p_cohort uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meylearn_profiles me
    where me.id = auth.uid() and me.role = 'mentor'
      and me.cohort_id is not null and me.cohort_id = p_cohort)
$$;

-- Derived level + badges (never stored on the profile).
create view public.meylearn_user_summary as
  select p.id as user_id, p.display_name, p.role, p.cohort_id, p.mentor_id,
    coalesce(sum(l.delta), 0)::int as xp,
    case when coalesce(sum(l.delta), 0) >= 1500 then 8
         when coalesce(sum(l.delta), 0) >= 999 then 7
         when coalesce(sum(l.delta), 0) >= 777 then 6
         when coalesce(sum(l.delta), 0) >= 555 then 5
         when coalesce(sum(l.delta), 0) >= 333 then 4
         when coalesce(sum(l.delta), 0) >= 222 then 3
         when coalesce(sum(l.delta), 0) >= 99 then 2
         else 1 end as level
  from public.meylearn_profiles p
  left join public.meylearn_points_ledger l on l.user_id = p.id
  group by p.id, p.display_name, p.role, p.cohort_id, p.mentor_id;

create view public.meylearn_badges as
  select p.id as user_id, 'first-steps'::text as badge,
         exists (select 1 from public.meylearn_attempts a where a.user_id = p.id) as earned
  from public.meylearn_profiles p
  union all
  select p.id, 'fraction-master',
         exists (select 1 from public.meylearn_mastery m
                  where m.user_id = p.id and m.skill_id = 'fraction-meaning' and m.score >= 0.8)
  from public.meylearn_profiles p
  union all
  select p.id, 'century-99',
         coalesce((select sum(delta) from public.meylearn_points_ledger l where l.user_id = p.id), 0) >= 99
  from public.meylearn_profiles p
  union all
  select p.id, 'course-finisher',
         exists (select 1 from public.meylearn_certificates c where c.user_id = p.id)
  from public.meylearn_profiles p
  union all
  select p.id, 'steady-11',
         (select count(*) from public.meylearn_attempts a where a.user_id = p.id) >= 11
  from public.meylearn_profiles p;

