-- MeyAgency stake exclusion — the two conflicted insiders can no longer
-- stake on a quest's market: its owner (who settles "failed" and attests
-- completions) and its accepting hero (who runs the quest and collects
-- the mint). place_stake re-checks both under the quest row lock, so the
-- rule holds even if a route is bypassed; the stakes route mirrors the
-- same check for a friendly 403 before the RPC. Function body otherwise
-- verbatim from 20261217140007 (balance check + escrow debit + stake row
-- in one transaction, service-role only).

create or replace function public.meyagency_place_stake(
  p_profile uuid, p_quest uuid, p_side text, p_points int, p_op uuid
)
returns table (stake_id uuid, balance_after int)
language plpgsql security definer set search_path = ''
as $$
declare
  q record;
  bal int;
  sid uuid;
begin
  stake_id := null;
  balance_after := 0;
  if p_points is null or p_points < 1 then
    raise exception 'stake points must be positive';
  end if;

  select * into q from public.meyagency_quests where id = p_quest for update;
  if not found then raise exception 'quest not found'; end if;
  if q.status not in ('open', 'in_play') then
    raise exception 'quest is not open for stakes';
  end if;
  if exists (select 1 from public.meyagency_settlements where quest_id = p_quest) then
    raise exception 'quest already settled';
  end if;

  -- Stake exclusion: the quest owner and the accepting hero are insiders
  -- to the outcome they would be betting on (owner attests + can declare
  -- failure; hero runs the quest toward the mint). Neither may stake.
  if p_profile = q.owner_id then
    raise exception 'quest owner cannot stake on their own quest';
  end if;
  if exists (
    select 1 from public.meyagency_acceptances a
     where a.quest_id = p_quest and a.hero_id = p_profile
       and a.status in ('active', 'submitted', 'completed')
  ) then
    raise exception 'accepting hero cannot stake on a quest they are running';
  end if;

  select coalesce(sum(points), 0) into bal
    from public.meyagency_ledger where profile_id = p_profile;
  if bal < p_points then
    raise exception 'insufficient points balance';
  end if;

  insert into public.meyagency_stakes (quest_id, profile_id, side, points, client_op_id)
  values (p_quest, p_profile, p_side, p_points, p_op)
  returning id into sid;

  insert into public.meyagency_ledger (profile_id, kind, points, quest_id, stake_id, note)
  values (
    p_profile, 'stake', -p_points, p_quest, sid,
    'Escrow: ' || p_points || ' pts on ' || p_side
  );

  stake_id := sid;
  balance_after := bal - p_points;
  return next;
  return;
end $$;

revoke execute on function public.meyagency_place_stake(uuid, uuid, text, int, uuid) from public, anon, authenticated;
grant execute on function public.meyagency_place_stake(uuid, uuid, text, int, uuid) to service_role;
