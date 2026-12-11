-- MeyLearn migration — RLS + demo seed.
-- policies, column grants, demo learner/mentor state via the grading function
-- Applied via Supabase MCP apply_migration under the matching name.

-- ---------------------------------------------------------------- RLS
alter table public.meylearn_cohorts enable row level security;
alter table public.meylearn_profiles enable row level security;
alter table public.meylearn_subjects enable row level security;
alter table public.meylearn_courses enable row level security;
alter table public.meylearn_units enable row level security;
alter table public.meylearn_skills enable row level security;
alter table public.meylearn_skill_prereqs enable row level security;
alter table public.meylearn_lessons enable row level security;
alter table public.meylearn_lesson_steps enable row level security;
alter table public.meylearn_exercises enable row level security;
alter table public.meylearn_attempts enable row level security;
alter table public.meylearn_mastery enable row level security;
alter table public.meylearn_reviews enable row level security;
alter table public.meylearn_points_ledger enable row level security;
alter table public.meylearn_certificates enable row level security;
alter table public.meylearn_discussions enable row level security;

-- Public curriculum reads.
create policy meylearn_subjects_read on public.meylearn_subjects for select to anon, authenticated using (true);
create policy meylearn_courses_read on public.meylearn_courses for select to anon, authenticated using (true);
create policy meylearn_units_read on public.meylearn_units for select to anon, authenticated using (true);
create policy meylearn_skills_read on public.meylearn_skills for select to anon, authenticated using (true);
create policy meylearn_prereqs_read on public.meylearn_skill_prereqs for select to anon, authenticated using (true);
create policy meylearn_lessons_read on public.meylearn_lessons for select to anon, authenticated using (true);
create policy meylearn_steps_read on public.meylearn_lesson_steps for select to anon, authenticated using (true);
create policy meylearn_exercises_read on public.meylearn_exercises for select to anon, authenticated using (true);
create policy meylearn_cohorts_read on public.meylearn_cohorts for select to authenticated using (true);

create policy meylearn_profiles_read on public.meylearn_profiles for select to authenticated
  using (id = auth.uid() or mentor_id = auth.uid()
         or public.meylearn_i_mentor_cohort(cohort_id));

create policy meylearn_attempts_read on public.meylearn_attempts for select to authenticated
  using (user_id = auth.uid() or public.meylearn_is_my_mentor(user_id));
create policy meylearn_mastery_read on public.meylearn_mastery for select to authenticated
  using (user_id = auth.uid() or public.meylearn_is_my_mentor(user_id));
create policy meylearn_reviews_read on public.meylearn_reviews for select to authenticated
  using (user_id = auth.uid() or public.meylearn_is_my_mentor(user_id));
create policy meylearn_ledger_read on public.meylearn_points_ledger for select to authenticated
  using (user_id = auth.uid() or public.meylearn_is_my_mentor(user_id));
create policy meylearn_certificates_read on public.meylearn_certificates for select to authenticated
  using (user_id = auth.uid() or public.meylearn_is_my_mentor(user_id));
create policy meylearn_discussions_read on public.meylearn_discussions for select to authenticated using (true);

-- Column grants: exercises are readable except answer_data (server-only).
revoke all on public.meylearn_exercises from anon, authenticated;
grant select (id, lesson_id, skill_id, kind, prompt, prompt_data, hint, sort)
  on public.meylearn_exercises to anon, authenticated;
-- No client writes anywhere in the learning engine: mutations go through
-- Next route handlers with the service client.
revoke insert, update, delete on all tables in schema public from anon, authenticated;
revoke all on public.meylearn_user_summary, public.meylearn_badges from anon, authenticated;
grant select on public.meylearn_user_summary, public.meylearn_badges to authenticated;
revoke all on function public.meylearn_apply_attempt(uuid, uuid, uuid, jsonb, int, int) from public, anon, authenticated;
revoke all on function public.meylearn_course_complete(uuid, text) from public, anon, authenticated;
grant execute on function public.meylearn_verify_certificate(text) to anon, authenticated;

-- ---------------------------------------------------------------- demo seed
-- Applied through the real grading function: mastery, reviews and XP
-- derive from these attempts exactly as live attempts do.
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '{"choice":2}'::jsonb, 0, 9000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', '{"value":0.75}'::jsonb, 0, 12000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', '{"value":5}'::jsonb, 1, 8000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', '{"choice":2}'::jsonb, 0, 7000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004', '{"value":6}'::jsonb, 0, 6000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000005', '{"value":12}'::jsonb, 0, 11000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000006', '{"choice":2}'::jsonb, 0, 9500);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000004', '{"value":6}'::jsonb, 0, 5000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000007', '{"pairs":{"1/2":"2/4","3/4":"6/8","1/3":"2/6","2/5":"4/10"}}'::jsonb, 1, 21000);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000008', '{"choice":1}'::jsonb, 0, 8800);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000009', '{"value":6}'::jsonb, 0, 9900);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000013', '{"value":0.07}'::jsonb, 0, 7600);
select public.meylearn_apply_attempt('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000013', '{"value":7}'::jsonb, 0, 4300);

-- Demo reviews queue: two skills are due now.
update public.meylearn_reviews set due_at = now() - interval '1 day'
 where user_id = '11111111-1111-4111-8111-111111111111' and skill_id = 'fraction-meaning';
update public.meylearn_reviews set due_at = now()
 where user_id = '11111111-1111-4111-8111-111111111111' and skill_id = 'equivalent-fractions';

insert into public.meylearn_discussions (lesson_id, author_id, body, created_at) values
  ('lesson-equivalent-fractions', '11111111-1111-4111-8111-111111111111',
   'I got 1/2 = 2/4 right in the matching, but why does the value stay the same when both numbers grow? It feels like the pie should get bigger.',
   now() - interval '2 hours'),
  ('lesson-equivalent-fractions', '22222222-2222-4222-8222-222222222222',
   'Picture the same pie re-sliced: cut each half into two quarters and there are 4 slices, but each slice is half the size — 2 quarters stack back into exactly the half you started with. Growing both numbers re-counts the same amount in smaller pieces.',
   now() - interval '1 hour');
