-- MeySuperpower migration — demo learner progress.
-- Applied through the real grading function so attempts, reviews and
-- derived completion match live traffic exactly. Demo student:
-- enrolled in Heroic Discipline & Craft, Lesson 1 complete, Lesson 2
-- nearly done (one miss corrected), two drills due now.
-- Applied via Supabase MCP apply_migration under the matching name.

insert into public.meysuperpower_enrolments (user_id, course_id, cohort_id) values
  ('5e57a110-5e57-4e57-8e57-5e57a1100001', 'discipline-craft',
   '5e57c330-5e57-4e57-8e57-5e57c3300003')
on conflict (user_id, course_id) do nothing;

select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000001', '5e57e000-0000-4000-8000-000000000001', '{"choice":1}'::jsonb, 0, 9000);
select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000002', '5e57e000-0000-4000-8000-000000000002', '{"choice":1}'::jsonb, 0, 11000);
select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000003', '5e57e000-0000-4000-8000-000000000003', '{"value":300}'::jsonb, 0, 8000);
select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000004', '5e57e000-0000-4000-8000-000000000004', '{"choice":1}'::jsonb, 1, 14000);
select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000005', '5e57e000-0000-4000-8000-000000000005', '{"mapping":{"Deliberate practice":"Working at your edge with feedback","Reflection":"Writing down what the attempt taught you","Recovery":"Sleep and rest that consolidate skill"}}'::jsonb, 0, 21000);
select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000006', '5e57e000-0000-4000-8000-000000000006', '{"value":4}'::jsonb, 0, 7000);
select public.meysuperpower_apply_attempt('5e57a110-5e57-4e57-8e57-5e57a1100001', '5e57b000-0000-4000-8000-000000000007', '5e57e000-0000-4000-8000-000000000006', '{"value":5}'::jsonb, 0, 6000);

update public.meysuperpower_reviews set due_at = now()
 where user_id = '5e57a110-5e57-4e57-8e57-5e57a1100001'
   and exercise_id = '5e57e000-0000-4000-8000-000000000003';
update public.meysuperpower_reviews set due_at = now() - interval '2 hours'
 where user_id = '5e57a110-5e57-4e57-8e57-5e57a1100001'
   and exercise_id = '5e57e000-0000-4000-8000-000000000006';
