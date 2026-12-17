-- meymatrix coach read — a coach reads their trainees' session rows
-- (needed for the Skills seat: derived levels beside assessments).
-- Writes stay owner-only; this is SELECT only, scoped by coach_id.

drop policy if exists meymatrix_sessions_coach_read on public.meymatrix_sessions;
create policy meymatrix_sessions_coach_read on public.meymatrix_sessions
  for select to authenticated
  using (
    exists (
      select 1 from public.meymatrix_profiles p
      where p.id = user_id and p.coach_id = auth.uid()
    )
  );

drop policy if exists meymatrix_enrolments_coach_read on public.meymatrix_enrolments;
create policy meymatrix_enrolments_coach_read on public.meymatrix_enrolments
  for select to authenticated
  using (
    exists (
      select 1 from public.meymatrix_profiles p
      where p.id = user_id and p.coach_id = auth.uid()
    )
  );
