-- meymatrix grants — table privileges beside the RLS policies.
-- Tables created via MCP received SELECT-only default grants for
-- anon/authenticated; writes need explicit DML grants (RLS policies
-- alone do not grant them). Catalogue stays select-only.

grant select, insert, update, delete
  on public.meymatrix_profiles,
     public.meymatrix_imports,
     public.meymatrix_sessions,
     public.meymatrix_assessments,
     public.meymatrix_enrolments
  to authenticated;

grant select
  on public.meymatrix_programmes,
     public.meymatrix_programme_stages,
     public.meymatrix_skills,
     public.meymatrix_scenarios,
     public.meymatrix_scenario_skills,
     public.meymatrix_equipment
  to anon, authenticated;
