-- MeySuperpower migration — completion/verify helpers + derived views.
-- Lesson completion = every exercise answered correctly at least once.
-- Rank ladder reads off derived counts (lessons/courses/certificates).
-- Applied via Supabase MCP apply_migration under the matching name.

create or replace function public.meysuperpower_lesson_complete(p_user uuid, p_lesson text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meysuperpower_lessons l
    where l.id = p_lesson)
    and not exists (
      select 1 from public.meysuperpower_exercises e
      where e.lesson_id = p_lesson
        and not exists (select 1 from public.meysuperpower_attempts a
          where a.user_id = p_user and a.exercise_id = e.id and a.correct))
$$;

create or replace function public.meysuperpower_course_complete(p_user uuid, p_course text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meysuperpower_lessons l where l.course_id = p_course)
    and not exists (
      select 1 from public.meysuperpower_lessons l
      where l.course_id = p_course
        and not public.meysuperpower_lesson_complete(p_user, l.id))
$$;

create or replace function public.meysuperpower_verify_certificate(p_code text)
returns table (course_title text, learner_name text, issued_at timestamptz, code text)
language sql stable security definer set search_path = public as $$
  select c.title, p.display_name, cert.issued_at, cert.code
  from public.meysuperpower_certificates cert
  join public.meysuperpower_courses c on c.id = cert.course_id
  join public.meysuperpower_profiles p on p.id = cert.user_id
  where cert.code = p_code
$$;

create or replace function public.meysuperpower_is_my_mentor(p_target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meysuperpower_profiles p
    where p.id = p_target and p.mentor_id = auth.uid())
$$;

create or replace function public.meysuperpower_my_cohort()
returns uuid language sql stable security definer set search_path = public as $$
  select cohort_id from public.meysuperpower_profiles where id = auth.uid()
$$;

create view public.meysuperpower_lesson_progress
  with (security_invoker = true) as
  select a.user_id, l.id as lesson_id, l.course_id,
    (select count(*) from public.meysuperpower_exercises e where e.lesson_id = l.id) as total_exercises,
    (select count(distinct a2.exercise_id) from public.meysuperpower_attempts a2
      where a2.user_id = a.user_id and a2.lesson_id = l.id and a2.correct) as correct_exercises
  from (select distinct user_id from public.meysuperpower_attempts) a
  join public.meysuperpower_lessons l on true
  group by a.user_id, l.id, l.course_id;

create view public.meysuperpower_user_summary
  with (security_invoker = true) as
  with per_course as (
    select lp.user_id, lp.course_id,
      every(lp.correct_exercises >= lp.total_exercises and lp.total_exercises > 0) as done
    from public.meysuperpower_lesson_progress lp group by lp.user_id, lp.course_id)
  select *, case
      when lessons_done >= 8 and courses_done >= 1 then 'Hero'
      when lessons_done >= 7 then 'Adept'
      when lessons_done >= 5 then 'Practitioner'
      when lessons_done >= 3 then 'Trainee'
      when lessons_done >= 1 then 'Cadet'
      else 'Applicant' end as rank
  from (
  select p.id as user_id, p.display_name, p.role, p.cohort_id, p.mentor_id,
    (select count(*) from public.meysuperpower_enrolments e where e.user_id = p.id) as enrolled_courses,
    (select count(*) from public.meysuperpower_lesson_progress lp
      where lp.user_id = p.id and lp.total_exercises > 0
        and lp.correct_exercises >= lp.total_exercises) as lessons_done,
    (select count(*) from per_course pc where pc.user_id = p.id and pc.done) as courses_done,
    (select count(*) from public.meysuperpower_certificates c where c.user_id = p.id) as certificates,
    (select coalesce(sum(a.xp_awarded), 0) from public.meysuperpower_attempts a where a.user_id = p.id)
      + 66 * (select count(*) from public.meysuperpower_certificates c where c.user_id = p.id) as xp
  from public.meysuperpower_profiles p) s;
