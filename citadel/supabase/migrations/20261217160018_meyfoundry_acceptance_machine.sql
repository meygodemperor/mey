-- MeyFoundry acceptance step: quality_check -> delivered_pending_hero
-- (forgemaster signs QC) -> delivered (the ORDER'S HERO confirms
-- receipt) or -> in_forge (hero reports an issue, note stamped).
-- Delivered counts only move on hero confirmation. Ledger moves are
-- unchanged (reserve at reservation, consume at forge start, release
-- on cancel); actor rules live inside the RPC by transition.

alter table public.meyfoundry_orders
  drop constraint if exists meyfoundry_orders_status_check;
alter table public.meyfoundry_orders
  add constraint meyfoundry_orders_status_check check (status in
    ('design', 'reserved', 'in_forge', 'quality_check',
     'delivered_pending_hero', 'delivered', 'cancelled'));

create or replace function public.meyfoundry_advance_order(
  p_order_id uuid, p_to text, p_actor uuid,
  p_client_op_id text default null, p_note text default ''
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_order public.meyfoundry_orders%rowtype;
  v_actor public.meyfoundry_profiles%rowtype;
  v_line public.meyfoundry_order_lines%rowtype;
  v_outstanding numeric;
  v_lot_id uuid;
  v_op text;
  v_master boolean;
  v_hero boolean;
  v_allowed boolean := false;
begin
  select * into v_order from public.meyfoundry_orders
   where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if p_client_op_id is not null
     and p_client_op_id = v_order.last_client_op_id then
    return v_order.status;
  end if;
  select * into v_actor from public.meyfoundry_profiles where id = p_actor;
  if not found then raise exception 'actor profile not found'; end if;
  if auth.uid() is not null and v_actor.user_id is distinct from auth.uid() then
    raise exception 'actor does not own this session';
  end if;
  v_master := v_actor.role = 'forgemaster';
  v_hero := p_actor = v_order.hero_profile_id;
  v_allowed := case v_order.status
    when 'design' then v_master and p_to in ('reserved', 'cancelled')
    when 'reserved' then v_master and p_to in ('in_forge', 'cancelled')
    when 'in_forge' then v_master and p_to in ('quality_check', 'cancelled')
    when 'quality_check' then v_master
      and p_to in ('delivered_pending_hero', 'in_forge', 'cancelled')
    when 'delivered_pending_hero' then
      (p_to = 'delivered' and v_hero)
      or (p_to = 'in_forge' and (v_hero or v_master))
      or (p_to = 'cancelled' and v_master)
    else false end;
  if not v_allowed then
    if v_order.status = 'delivered_pending_hero' and p_to = 'delivered' then
      raise exception 'only the hero this build is for confirms receipt';
    end if;
    raise exception 'invalid transition % -> % for this actor',
      v_order.status, p_to;
  end if;
  v_op := coalesce(p_client_op_id, 'adv-' || p_order_id::text || '-' || p_to);
  for v_line in
    select * from public.meyfoundry_order_lines where order_id = p_order_id
  loop
    select coalesce(sum(case l.kind
      when 'reserve' then l.qty
      when 'consume' then -l.qty
      when 'release' then -l.qty else 0 end), 0)
    into v_outstanding
    from public.meyfoundry_ledger l
    where l.order_id = p_order_id and l.material_id = v_line.material_id;
    if p_to = 'reserved' then
      v_lot_id := v_line.lot_id;
      if v_lot_id is null then
        select id into v_lot_id from public.meyfoundry_lots
         where material_id = v_line.material_id
         order by received_at asc limit 1;
      end if;
      insert into public.meyfoundry_ledger
        (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id)
      values
        (v_line.material_id, v_lot_id, p_order_id, 'reserve', v_line.qty,
         v_line.unit_cost_cents, coalesce(p_note, ''), p_actor,
         v_op || ':' || v_line.material_id::text || ':reserve');
    elsif p_to = 'in_forge' and v_order.status = 'reserved' then
      if v_outstanding > 0 then
        insert into public.meyfoundry_ledger
          (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id)
        values
          (v_line.material_id, v_line.lot_id, p_order_id, 'consume', v_outstanding,
           v_line.unit_cost_cents, coalesce(p_note, ''), p_actor,
           v_op || ':' || v_line.material_id::text || ':consume');
      end if;
    elsif p_to = 'cancelled' then
      if v_outstanding > 0 then
        insert into public.meyfoundry_ledger
          (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id)
        values
          (v_line.material_id, v_line.lot_id, p_order_id, 'release', v_outstanding,
           v_line.unit_cost_cents, coalesce(p_note, ''), p_actor,
           v_op || ':' || v_line.material_id::text || ':release');
      end if;
    end if;
  end loop;
  update public.meyfoundry_orders set
    status = p_to,
    status_by = p_actor,
    status_at = now(),
    last_client_op_id = p_client_op_id,
    status_history = status_history || jsonb_build_array(jsonb_build_object(
      'to', p_to, 'by', p_actor, 'at', now(), 'note', coalesce(p_note, ''))),
    updated_at = now()
  where id = p_order_id;
  return p_to;
end $$;

notify pgrst, 'reload schema';
