-- MeyLearn: cohort members may read each other's profiles (discussion
-- author names, cohort lists). Without this the mentor's posts rendered
-- as anonymous "Learner" in a learner's thread.
create or replace function public.meylearn_my_cohort()
returns uuid language sql stable security definer set search_path = public as $$
  select cohort_id from public.meylearn_profiles where id = auth.uid()
$$;
create policy meylearn_profiles_cohort_read on public.meylearn_profiles for select to authenticated
  using (cohort_id is not null and cohort_id = public.meylearn_my_cohort());
