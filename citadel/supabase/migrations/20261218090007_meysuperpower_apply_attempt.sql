-- MeySuperpower migration — server-side grading attempt function.
-- Grades against answer_data (never sent to clients), writes the
-- attempt idempotently on the client attempt id, climbs the drill
-- ladder, and derives lesson/course completion.
-- Applied via Supabase MCP apply_migration under the matching name.

create or replace function public.meysuperpower_apply_attempt(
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
  att record;
  v_score numeric := 0;
  v_correct boolean := false;
  v_xp int := 0;
  v_prev record;
  v_ease numeric;
  v_reps int;
  v_interval numeric;
  v_due timestamptz;
  v_lesson_done boolean;
  v_course_done boolean;
  v_ladder numeric[] := array[1, 3, 7, 16, 35];
begin
  -- Idempotency: the attempt id is the outbox row id; a retry is a no-op.
  select * into att from public.meysuperpower_attempts where id = p_client_attempt_id;
  if found then
    return jsonb_build_object(
      'duplicate', true, 'correct', att.correct, 'score', att.score,
      'xp_awarded', att.xp_awarded, 'exercise_id', att.exercise_id,
      'lesson_id', att.lesson_id, 'course_id', att.course_id);
  end if;

  select * into ex from public.meysuperpower_exercises where id = p_exercise_id;
  if not found then raise exception 'unknown exercise %', p_exercise_id; end if;

  case ex.kind
    when 'mcq' then
      v_correct := coalesce((p_answer ->> 'choice')::int, -1)
                   = coalesce((ex.answer_data ->> 'correct')::int, -2);
      v_score := case when v_correct then 1 else 0 end;
    when 'numeric' then
      v_correct := p_answer ->> 'value' is not null
        and abs((p_answer ->> 'value')::numeric - (ex.answer_data ->> 'target')::numeric)
            <= coalesce((ex.answer_data ->> 'tolerance')::numeric, 0.01);
      v_score := case when v_correct then 1 else 0 end;
    when 'matching' then
      select coalesce(avg(case when p_answer -> 'mapping' ->> k = v then 1.0 else 0 end), 0)
        into v_score
        from jsonb_each_text(ex.answer_data -> 'pairs') as kv(k, v);
      v_correct := v_score >= 1;
    else
      v_score := 0;
  end case;

  -- First correct answer per exercise banks 11 XP; repeats bank 0.
  if v_correct and not exists (
    select 1 from public.meysuperpower_attempts a
    where a.user_id = p_user and a.exercise_id = ex.id and a.correct) then
    v_xp := 11;
  end if;

  insert into public.meysuperpower_attempts
    (id, user_id, exercise_id, lesson_id, course_id, answer, correct, score, xp_awarded, hints_used, time_ms)
  values
    (p_client_attempt_id, p_user, ex.id, ex.lesson_id,
     (select course_id from public.meysuperpower_lessons where id = ex.lesson_id),
     p_answer, v_correct, v_score, v_xp, greatest(p_hints, 0), greatest(p_time_ms, 0));

  -- Drill ladder (own rungs): correct climbs 1,3,7,16,35 days scaled by
  -- ease; a miss resets to a revisit in 11 minutes.
  select * into v_prev from public.meysuperpower_reviews
   where user_id = p_user and exercise_id = ex.id;
  v_ease := coalesce(v_prev.ease, 2.5);
  v_reps := coalesce(v_prev.repetitions, 0);
  if v_correct then
    v_ease := least(2.8, v_ease + case when p_hints = 0 then 0.1 when p_hints = 1 then 0 else -0.05 end);
    v_interval := greatest(1, round(v_ladder[least(v_reps + 1, 5)] * v_ease / 2.5));
    v_reps := v_reps + 1;
    v_due := now() + (v_interval || ' days')::interval;
  else
    v_ease := greatest(1.3, v_ease - 0.2);
    v_interval := 0;
    v_reps := 0;
    v_due := now() + interval '11 minutes';
  end if;
  insert into public.meysuperpower_reviews
    (user_id, exercise_id, ease, interval_days, repetitions, due_at, updated_at)
  values (p_user, ex.id, v_ease, v_interval, v_reps, v_due, now())
  on conflict (user_id, exercise_id) do update set
    ease = excluded.ease, interval_days = excluded.interval_days,
    repetitions = excluded.repetitions, due_at = excluded.due_at,
    updated_at = now();

  select public.meysuperpower_lesson_complete(p_user, ex.lesson_id) into v_lesson_done;
  select public.meysuperpower_course_complete(p_user,
    (select course_id from public.meysuperpower_lessons where id = ex.lesson_id)) into v_course_done;

  return jsonb_build_object(
    'duplicate', false, 'correct', v_correct, 'score', v_score,
    'xp_awarded', v_xp, 'exercise_id', ex.id, 'lesson_id', ex.lesson_id,
    'lesson_complete', v_lesson_done, 'course_complete', v_course_done,
    'review_due_at', v_due, 'interval_days', v_interval);
end $$;

