-- MeyMatrix seed 3c: demo trainee sessions, part 2 of 2.
-- Crowd cleared, night route nearly cleared, first ladder runs.

insert into public.meymatrix_sessions
  (user_id, client_session_id, scenario_slug, skill_id, duration_sec,
   score, heart_rate_avg, heart_rate_max, attempts, source, played_at)
values
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-08', 'breathing-room',
   (select id from public.meymatrix_skills where slug = 'composure'),
   400, 64, 80, 91, 1, 'seed', now() - interval '4 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-09', 'crowd-calm',
   (select id from public.meymatrix_skills where slug = 'situational-awareness'),
   560, 61, 97, 112, 2, 'seed', now() - interval '4 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-10', 'target-range-101',
   (select id from public.meymatrix_skills where slug = 'targeting'),
   580, 71, 91, 104, 2, 'seed', now() - interval '3 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-11', 'night-route',
   (select id from public.meymatrix_skills where slug = 'locomotion'),
   760, 57, 93, 109, 2, 'seed', now() - interval '2 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-12', 'night-route',
   (select id from public.meymatrix_skills where slug = 'situational-awareness'),
   740, 68, 90, 105, 1, 'seed', now() - interval '1 day'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-13', 'precision-ladder',
   (select id from public.meymatrix_skills where slug = 'targeting'),
   640, 66, 96, 113, 3, 'seed', now() - interval '20 hours'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-14', 'moving-targets',
   (select id from public.meymatrix_skills where slug = 'threat-assessment'),
   620, 59, 101, 119, 3, 'seed', now() - interval '6 hours')
on conflict (user_id, client_session_id) where client_session_id is not null do nothing;
