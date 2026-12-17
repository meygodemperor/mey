-- MeyMatrix seed 3a: demo coach + trainee profiles.
-- UUIDs are this app's allocated pair on the shared project
-- (decade01/decade02 — checked unique fleet-wide). Auth users are
-- created by meymatrix-web/scripts/seed-auth.mjs with these ids;
-- profiles are inserted coach-first so the trainee FK resolves.

insert into public.meymatrix_profiles (id, display_name, role, coach_id) values
  ('decade02-deca-4de2-8de2-000000000002', 'Coach Merritt', 'coach', null)
on conflict (id) do nothing;

insert into public.meymatrix_profiles (id, display_name, role, coach_id) values
  ('decade01-deca-4de1-8de1-000000000001', 'Ada Voss', 'trainee',
   'decade02-deca-4de2-8de2-000000000002')
on conflict (id) do nothing;

insert into public.meymatrix_enrolments (user_id, programme_id, current_stage_id)
select 'decade01-deca-4de1-8de1-000000000001', p.id, st.id
from public.meymatrix_programmes p
join public.meymatrix_programme_stages st
  on st.programme_id = p.id and st.sort = 4
where p.slug = 'first-light'
on conflict (user_id, programme_id) do nothing;

insert into public.meymatrix_assessments (trainee_id, assessor_id, skill_id, level, note)
select 'decade01-deca-4de1-8de1-000000000001',
       'decade02-deca-4de2-8de2-000000000002', k.id, 3,
       'Range discipline is real. Night work is where the level gets honest.'
from public.meymatrix_skills k where k.slug = 'targeting'
on conflict do nothing;
