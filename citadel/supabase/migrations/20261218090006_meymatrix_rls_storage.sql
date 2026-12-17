-- meymatrix RLS + import storage bucket.
-- Owner-scoped: trainees/coaches see only their own profiles,
-- imports, sessions, assessments and enrolments. The authored
-- catalogue (programmes, stages, skills, scenarios, equipment) is
-- public read — it is library content, not user data. Uploads land
-- in the private meymatrix-imports bucket under <user_id>/.

alter table public.meymatrix_profiles enable row level security;
alter table public.meymatrix_programmes enable row level security;
alter table public.meymatrix_programme_stages enable row level security;
alter table public.meymatrix_skills enable row level security;
alter table public.meymatrix_scenarios enable row level security;
alter table public.meymatrix_scenario_skills enable row level security;
alter table public.meymatrix_equipment enable row level security;
alter table public.meymatrix_imports enable row level security;
alter table public.meymatrix_sessions enable row level security;
alter table public.meymatrix_assessments enable row level security;
alter table public.meymatrix_enrolments enable row level security;

drop policy if exists meymatrix_profiles_read on public.meymatrix_profiles;
create policy meymatrix_profiles_read on public.meymatrix_profiles
  for select to authenticated
  using (id = auth.uid() or coach_id = auth.uid());
drop policy if exists meymatrix_profiles_insert on public.meymatrix_profiles;
create policy meymatrix_profiles_insert on public.meymatrix_profiles
  for insert to authenticated with check (id = auth.uid());
drop policy if exists meymatrix_profiles_update on public.meymatrix_profiles;
create policy meymatrix_profiles_update on public.meymatrix_profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists meymatrix_programmes_read on public.meymatrix_programmes;
create policy meymatrix_programmes_read on public.meymatrix_programmes
  for select to anon, authenticated using (true);
drop policy if exists meymatrix_stages_read on public.meymatrix_programme_stages;
create policy meymatrix_stages_read on public.meymatrix_programme_stages
  for select to anon, authenticated using (true);
drop policy if exists meymatrix_skills_read on public.meymatrix_skills;
create policy meymatrix_skills_read on public.meymatrix_skills
  for select to anon, authenticated using (true);
drop policy if exists meymatrix_scenarios_read on public.meymatrix_scenarios;
create policy meymatrix_scenarios_read on public.meymatrix_scenarios
  for select to anon, authenticated using (true);
drop policy if exists meymatrix_scenario_skills_read on public.meymatrix_scenario_skills;
create policy meymatrix_scenario_skills_read on public.meymatrix_scenario_skills
  for select to anon, authenticated using (true);
drop policy if exists meymatrix_equipment_read on public.meymatrix_equipment;
create policy meymatrix_equipment_read on public.meymatrix_equipment
  for select to anon, authenticated using (true);

drop policy if exists meymatrix_imports_owner on public.meymatrix_imports;
create policy meymatrix_imports_owner on public.meymatrix_imports
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists meymatrix_sessions_owner on public.meymatrix_sessions;
create policy meymatrix_sessions_owner on public.meymatrix_sessions
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists meymatrix_enrolments_owner on public.meymatrix_enrolments;
create policy meymatrix_enrolments_owner on public.meymatrix_enrolments
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists meymatrix_assessments_read on public.meymatrix_assessments;
create policy meymatrix_assessments_read on public.meymatrix_assessments
  for select to authenticated
  using (trainee_id = auth.uid() or assessor_id = auth.uid());
drop policy if exists meymatrix_assessments_insert on public.meymatrix_assessments;
create policy meymatrix_assessments_insert on public.meymatrix_assessments
  for insert to authenticated
  with check (
    assessor_id = auth.uid()
    and (
      trainee_id = auth.uid()
      or exists (
        select 1 from public.meymatrix_profiles p
        where p.id = trainee_id and p.coach_id = auth.uid()
      )
    )
  );

insert into storage.buckets (id, name, public)
values ('meymatrix-imports', 'meymatrix-imports', false)
on conflict (id) do nothing;

drop policy if exists meymatrix_imports_read on storage.objects;
create policy meymatrix_imports_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'meymatrix-imports'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists meymatrix_imports_write on storage.objects;
create policy meymatrix_imports_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'meymatrix-imports'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists meymatrix_imports_delete on storage.objects;
create policy meymatrix_imports_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'meymatrix-imports'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
