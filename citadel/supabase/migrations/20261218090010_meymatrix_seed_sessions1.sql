-- MeyMatrix seed 3b: demo trainee sessions, part 1 of 2.
-- An improving story the derived views can read: breathing-room
-- heart rate falls as scores rise; range scores climb run by run.

insert into public.meymatrix_sessions
  (user_id, client_session_id, scenario_slug, skill_id, duration_sec,
   score, heart_rate_avg, heart_rate_max, attempts, source, played_at)
values
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-01', 'breathing-room',
   (select id from public.meymatrix_skills where slug = 'composure'),
   420, 42, 94, 108, 2, 'seed', now() - interval '12 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-02', 'target-range-101',
   (select id from public.meymatrix_skills where slug = 'targeting'),
   600, 48, 102, 121, 3, 'seed', now() - interval '11 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-03', 'breathing-room',
   (select id from public.meymatrix_skills where slug = 'composure'),
   420, 58, 86, 99, 2, 'seed', now() - interval '9 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-04', 'target-range-101',
   (select id from public.meymatrix_skills where slug = 'targeting'),
   610, 55, 98, 114, 3, 'seed', now() - interval '8 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-05', 'crowd-calm',
   (select id from public.meymatrix_skills where slug = 'situational-awareness'),
   540, 52, 105, 126, 2, 'seed', now() - interval '7 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-06', 'target-range-101',
   (select id from public.meymatrix_skills where slug = 'targeting'),
   590, 63, 95, 110, 2, 'seed', now() - interval '6 days'),
  ('decade01-deca-4de1-8de1-000000000001', 'seed-ada-07', 'night-route',
   (select id from public.meymatrix_skills where slug = 'locomotion'),
   780, 44, 99, 118, 2, 'seed', now() - interval '5 days')
on conflict (user_id, client_session_id) where client_session_id is not null do nothing;
