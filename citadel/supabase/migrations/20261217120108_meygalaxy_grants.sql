-- MeyGalaxy table grants (round 1 shipped RLS policies without grants;
-- this project's default privileges grant SELECT only, so authenticated
-- writes died with "permission denied for table"). RLS above remains the
-- authority; these grants only open the door RLS then filters per owner.

grant select, insert, update on public.meygalaxy_profiles to authenticated;
grant select on public.meygalaxy_worlds to anon, authenticated;
grant insert, update, delete on public.meygalaxy_worlds to authenticated;
grant select, insert, update, delete on public.meygalaxy_parts to authenticated;
grant select, insert, update, delete on public.meygalaxy_designs to authenticated;
grant select, insert, update, delete on public.meygalaxy_design_parts to authenticated;
grant select, insert, update, delete on public.meygalaxy_missions to authenticated;
grant select, insert, update, delete on public.meygalaxy_mission_phases to authenticated;
grant select, insert, update on public.meygalaxy_simulations to authenticated;
grant select, insert, update, delete on public.meygalaxy_research to authenticated;
