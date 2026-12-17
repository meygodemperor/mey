-- MeyFoundry return stock: delivered kit comes back (damaged, wrong
-- fit, recalled) into available stock. Ledger 'return' rows raise
-- on-hand (view 07 already derives them); the RPC is the only writer.
-- Actor: the order's hero or a forgemaster, attribution-stamped with
-- the reason. Each material can return at most its consumed amount
-- minus prior returns on this order. Idempotent on client_op_id.

create function public.meyfoundry_return_stock(
  p_order uuid, p_actor uuid, p_lines jsonb,
  p_reason text, p_client_op_id text
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_order public.meyfoundry_orders%rowtype;
  v_actor public.meyfoundry_profiles%rowtype;
  v_line jsonb;
  v_material_id uuid;
  v_qty numeric;
  v_returnable numeric;
  v_lot_id uuid;
  v_cost integer;
  v_rows integer := 0;
  v_existing integer;
begin
  select * into v_order from public.meyfoundry_orders
   where id = p_order for update;
  if not found then raise exception 'order not found'; end if;
  select * into v_actor from public.meyfoundry_profiles where id = p_actor;
  if not found then raise exception 'actor profile not found'; end if;
  if auth.uid() is not null and v_actor.user_id is distinct from auth.uid() then
    raise exception 'actor does not own this session';
  end if;
  if p_actor is distinct from v_order.hero_profile_id
     and v_actor.role <> 'forgemaster' then
    raise exception 'only the hero this build is for (or a forgemaster) returns its stock';
  end if;
  if v_order.status <> 'delivered' then
    raise exception 'stock returns only after delivery (order is %)', v_order.status;
  end if;
  select count(*) into v_existing from public.meyfoundry_ledger
   where client_op_id like p_client_op_id || ':%';
  if v_existing > 0 then return v_existing; end if;
  if coalesce(jsonb_array_length(p_lines), 0) = 0 then
    raise exception 'a return needs at least one material line';
  end if;
  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_material_id := (v_line ->> 'material_id')::uuid;
    v_qty := (v_line ->> 'qty')::numeric;
    if v_qty is null or v_qty <= 0 then
      raise exception 'return quantity must be positive';
    end if;
    select
      coalesce(sum(case when l.kind = 'consume' then l.qty else 0 end), 0)
      - coalesce(sum(case when l.kind = 'return' then l.qty else 0 end), 0)
    into v_returnable
    from public.meyfoundry_ledger l
    where l.order_id = p_order and l.material_id = v_material_id;
    if v_qty > v_returnable then
      raise exception 'return of % exceeds consumed-minus-returned (%) for this order',
        v_qty, v_returnable;
    end if;
    select lot_id, unit_cost_cents into v_lot_id, v_cost
    from public.meyfoundry_order_lines
    where order_id = p_order and material_id = v_material_id;
    if not found then raise exception 'material is not on this order'; end if;
    insert into public.meyfoundry_ledger
      (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id)
    values
      (v_material_id, v_lot_id, p_order, 'return', v_qty, v_cost,
       coalesce(p_reason, ''), p_actor,
       p_client_op_id || ':' || v_material_id::text || ':return');
    v_rows := v_rows + 1;
  end loop;
  update public.meyfoundry_orders set updated_at = now() where id = p_order;
  return v_rows;
end $$;
