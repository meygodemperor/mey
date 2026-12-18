-- MeySuperpower migration — RLS + grants.
-- Catalogue is public-read; learner state is owner-scoped with mentor
-- read-through for cohort views. No client writes except enrolments
-- (owner insert via the enrol route); attempts/certificates mutate
-- only through service-client route handlers.
-- Applied via Supabase MCP apply_migration under the matching name.

alter table public.meysuperpower_cohorts enable row level security;
alter table public.meysuperpower_profiles enable row level security;
alter table public.meysuperpower_courses enable row level security;
alter table public.meysuperpower_modules enable row level security;
alter table public.meysuperpower_lessons enable row level security;
alter table public.meysuperpower_lesson_steps enable row level security;
alter table public.meysuperpower_exercises enable row level security;
alter table public.meysuperpower_enrolments enable row level security;
alter table public.meysuperpower_attempts enable row level security;
alter table public.meysuperpower_reviews enable row level security;
alter table public.meysuperpower_certificates enable row level security;

create policy meysuperpower_courses_read on public.meysuperpower_courses
  for select to anon, authenticated using (published);
create policy meysuperpower_modules_read on public.meysuperpower_modules
  for select to anon, authenticated using (true);
create policy meysuperpower_lessons_read on public.meysuperpower_lessons
  for select to anon, authenticated using (true);
create policy meysuperpower_steps_read on public.meysuperpower_lesson_steps
  for select to anon, authenticated using (true);
create policy meysuperpower_exercises_read on public.meysuperpower_exercises
  for select to anon, authenticated using (true);
create policy meysuperpower_cohorts_read on public.meysuperpower_cohorts
  for select to authenticated using (true);

create policy meysuperpower_profiles_read on public.meysuperpower_profiles
  for select to authenticated
  using (id = auth.uid() or mentor_id = auth.uid()
         or (cohort_id is not null and cohort_id = public.meysuperpower_my_cohort()));

create policy meysuperpower_enrolments_read on public.meysuperpower_enrolments
  for select to authenticated
  using (user_id = auth.uid() or public.meysuperpower_is_my_mentor(user_id));
create policy meysuperpower_enrolments_insert on public.meysuperpower_enrolments
  for insert to authenticated with check (user_id = auth.uid());

create policy meysuperpower_attempts_read on public.meysuperpower_attempts
  for select to authenticated
  using (user_id = auth.uid() or public.meysuperpower_is_my_mentor(user_id));
create policy meysuperpower_reviews_read on public.meysuperpower_reviews
  for select to authenticated
  using (user_id = auth.uid() or public.meysuperpower_is_my_mentor(user_id));
create policy meysuperpower_certificates_read on public.meysuperpower_certificates
  for select to authenticated
  using (user_id = auth.uid() or public.meysuperpower_is_my_mentor(user_id));

-- Column grants: exercises readable except answer_data (server-only).
revoke all on public.meysuperpower_exercises from anon, authenticated;
grant select (id, lesson_id, kind, prompt, prompt_data, hint, sort)
  on public.meysuperpower_exercises to anon, authenticated;
-- AMENDED 2026-12-18 (after the applied version shipped): the original
-- line here was a schema-wide blanket revoke copied from the MeyLearn
-- template — it stripped EVERY app's authenticated/anon write grants on
-- the shared project (MeyAvatar board sync broke; see restore migration
-- 20261218130000). The revoke is now scoped to MeySuperpower tables only,
-- which is all this migration ever meant. The applied version's damage
-- was undone by 20261218130000; this file is the corrected record.
revoke insert, update, delete on public.meysuperpower_cohorts,
  public.meysuperpower_profiles, public.meysuperpower_courses,
  public.meysuperpower_modules, public.meysuperpower_lessons,
  public.meysuperpower_lesson_steps, public.meysuperpower_exercises,
  public.meysuperpower_enrolments, public.meysuperpower_attempts,
  public.meysuperpower_reviews, public.meysuperpower_certificates
  from anon, authenticated;
grant insert on public.meysuperpower_enrolments to authenticated;
revoke all on public.meysuperpower_lesson_progress, public.meysuperpower_user_summary
  from anon, authenticated;
grant select on public.meysuperpower_lesson_progress, public.meysuperpower_user_summary
  to authenticated;
revoke all on function public.meysuperpower_apply_attempt(uuid, uuid, uuid, jsonb, int, int)
  from public, anon, authenticated;
revoke all on function public.meysuperpower_lesson_complete(uuid, text) from public, anon, authenticated;
revoke all on function public.meysuperpower_course_complete(uuid, text) from public, anon, authenticated;
grant execute on function public.meysuperpower_verify_certificate(text) to anon, authenticated;
