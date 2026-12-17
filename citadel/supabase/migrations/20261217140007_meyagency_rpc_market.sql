-- MeyAgency market RPCs — the money paths, each in ONE transaction.
-- meyagency_place_stake: balance check + escrow debit + stake row land
-- together, so a stake can never exist without its escrow debit (or the
-- reverse). meyagency_settle_quest: row-locks the quest, re-checks the
-- outcome authority (quorum-completed acceptance, or the quest owner
-- declaring failure), pays winners pro-rata from the whole pool with
-- the rounding dust to the largest stakes (payouts sum EXACTLY to the
-- pool), and records the settlement — unique(quest_id) + the payout-
-- once index make a second settle a no-op (already=true, pays 0).
-- Callable by the service role only (route handlers via svc()).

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

create or replace function public.meyagency_settle_quest(
  p_quest uuid, p_outcome text, p_by uuid
)
returns table (settled boolean, already boolean, payout_total int, winners int, outcome text)
language plpgsql security definer set search_path = ''
as $$
declare
  q record;
  pool_total int := 0;
  winners_pool int := 0;
  paid int := 0;
  win_count int := 0;
  s record;
  share int;
  dust int;
  hero_id uuid;
begin
  settled := false;
  already := false;
  payout_total := 0;
  winners := 0;
  outcome := coalesce(p_outcome, '');

  select * into q from public.meyagency_quests where id = p_quest for update;
  if not found then return next; return; end if;

  -- Double-settle impossible: the settlement row is the lock record.
  if exists (select 1 from public.meyagency_settlements where quest_id = p_quest) then
    already := true;
    settled := true;
    select outcome as o into outcome from public.meyagency_settlements where quest_id = p_quest;
    return next;
    return;
  end if;

  if p_outcome = 'completed' then
    -- A quest completes only through a quorum-completed acceptance.
    select a.hero_id into hero_id
      from public.meyagency_acceptances a
     where a.quest_id = p_quest and a.status = 'completed'
     order by a.completed_at
     limit 1;
    if hero_id is null then
      raise exception 'no quorum-completed acceptance for this quest';
    end if;
  elsif p_outcome = 'failed' then
    -- Only the quest owner can declare failure (deadline blown, quest
    -- abandoned) — anyone else's settle attempt is refused here.
    if p_by is null or p_by <> q.owner_id then
      raise exception 'only the quest owner can declare a quest failed';
    end if;
    hero_id := null;
  else
    raise exception 'unknown outcome';
  end if;

  select ctx.pool, ctx.winpool into pool_total, winners_pool
    from (
      select
        coalesce(sum(points) filter (where status = 'escrowed'), 0) as pool,
        coalesce(sum(points) filter (where status = 'escrowed' and side = p_outcome), 0) as winpool
      from public.meyagency_stakes
      where quest_id = p_quest
    ) ctx;

  if winners_pool > 0 then
    -- Pro-rata shares in ONE insert: floor shares plus the rounding
    -- dust (pool - sum of floors, always < winner count) as +1 to the
    -- largest stakes first — payouts sum EXACTLY to the pool on the
    -- first write, no top-up rows (payout-once index forbids them).
    with ranked as (
      select
        s.id as stake_row_id,
        s.profile_id,
        s.points as stake_points,
        floor(s.points::numeric * pool_total / winners_pool)::int as base_share,
        row_number() over (order by s.points desc, s.created_at asc) as rn,
        (pool_total - coalesce(sum(floor(s.points::numeric * pool_total / winners_pool)::int), 0)) as dust
      from public.meyagency_stakes s
      where s.quest_id = p_quest and s.status = 'escrowed' and s.side = p_outcome
    )
    insert into public.meyagency_ledger (profile_id, kind, points, quest_id, stake_id, note)
    select
      r.profile_id,
      'payout',
      r.base_share + (case when r.rn <= r.dust then 1 else 0 end),
      p_quest,
      r.stake_row_id,
      'Won: ' || r.stake_points || ' pts on ' || p_outcome
        || ' paid ' || (r.base_share + (case when r.rn <= r.dust then 1 else 0 end))
    from ranked r
    where (r.base_share + (case when r.rn <= r.dust then 1 else 0 end)) > 0
    on conflict do nothing;

    select coalesce(sum(l.points), 0) into paid
      from public.meyagency_ledger l
     where l.quest_id = p_quest and l.kind = 'payout';

    select count(*) into win_count
      from public.meyagency_stakes
     where quest_id = p_quest and status = 'escrowed' and side = p_outcome;

    update public.meyagency_stakes
       set status = 'won'
     where quest_id = p_quest and status = 'escrowed' and side = p_outcome;
    update public.meyagency_stakes
       set status = 'lost'
     where quest_id = p_quest and status = 'escrowed';
  else
    -- Nobody backed the outcome: escrow refunds in full, house keeps 0.
    for s in
      select * from public.meyagency_stakes
       where quest_id = p_quest and status = 'escrowed'
    loop
      insert into public.meyagency_ledger (profile_id, kind, points, quest_id, stake_id, note)
      values (
        s.profile_id, 'refund', s.points, p_quest, s.id,
        'Refund: no winning stakes on this quest'
      )
      on conflict do nothing;
      paid := paid + s.points;
      update public.meyagency_stakes set status = 'refunded' where id = s.id;
    end loop;
  end if;

  update public.meyagency_quests
     set status = p_outcome, outcome = p_outcome, resolved_at = now()
   where id = p_quest;

  insert into public.meyagency_settlements
    (quest_id, outcome, settled_by, pool_total, winners_pool, payout_total)
  values (p_quest, p_outcome, p_by, pool_total, winners_pool, paid);

  -- Quest reward mints once to the completing hero (mint-once index).
  if p_outcome = 'completed' and hero_id is not null then
    insert into public.meyagency_ledger (profile_id, kind, points, quest_id, note)
    values (
      hero_id, 'mint', q.reward_points, p_quest,
      'Quest reward: ' || q.title
    )
    on conflict do nothing;
  end if;

  settled := true;
  payout_total := paid;
  winners := win_count;
  outcome := p_outcome;
  return next;
  return;
end $$;

create or replace function public.meyagency_maybe_complete(p_acceptance uuid)
returns table (completed boolean, quest_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare
  a record;
  kinds int;
begin
  completed := false;
  quest_id := null;
  select * into a from public.meyagency_acceptances where id = p_acceptance for update;
  if not found then return next; return; end if;
  quest_id := a.quest_id;
  if a.status = 'completed' then
    completed := true;
    return next;
    return;
  end if;
  select count(distinct kind) into kinds
    from public.meyagency_attestations where acceptance_id = p_acceptance;
  if kinds >= 2 then
    update public.meyagency_acceptances
       set status = 'completed', completed_at = now()
     where id = p_acceptance;
    update public.meyagency_quests
       set status = 'in_play'
     where id = a.quest_id and status = 'open';
    completed := true;
  end if;
  return next;
  return;
end $$;

revoke execute on function public.meyagency_place_stake(uuid, uuid, text, int, uuid) from public, anon, authenticated;
revoke execute on function public.meyagency_settle_quest(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.meyagency_maybe_complete(uuid) from public, anon, authenticated;
grant execute on function public.meyagency_place_stake(uuid, uuid, text, int, uuid) to service_role;
grant execute on function public.meyagency_settle_quest(uuid, text, uuid) to service_role;
grant execute on function public.meyagency_maybe_complete(uuid) to service_role;
