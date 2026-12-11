-- ============================================================================
-- Migration: meyvanguard_squads_captain_policy
-- Purpose:   Captain transfer — the captain_update WITH CHECK required
--            the NEW leader to be the caller, so transferring captaincy
--            to another hero was rejected by RLS. The route enforces
--            captain-only transfer/archive; RLS now checks the caller
--            is a seated hero and the row was theirs to command.
-- ============================================================================

drop policy if exists meyvanguard_squads_captain_update on public.meyvanguard_squads;
create policy meyvanguard_squads_captain_update on public.meyvanguard_squads
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squads.leader_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid())));
