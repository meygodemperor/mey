-- MeyFoundry RPCs (part 1): create_order + receive_lot. Both are
-- SECURITY DEFINER atomic units: the order row + its BOM lines land
-- together (costs snapshot from material/lot at creation), and a lot
-- receipt lands with its ledger 'in' row. Idempotent on client_op_id
-- (the offline outbox key) — a replay returns the existing row ids.
-- Actor check: when called under a user session the profile must
-- belong to auth.uid(); service-role calls (seeds) pass with no session.

create or replace function public.meyfoundry_create_order(
  p_actor uuid, p_hero uuid, p_item uuid, p_title text,
  p_lines jsonb, p_client_op_id text, p_note text default ''
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor public.meyfoundry_profiles%rowtype;
  v_order_id uuid;
  v_code text;
  v_line jsonb;
  v_material public.meyfoundry_materials%rowtype;
  v_lot_cost integer;
begin
  if p_client_op_id is not null then
    select id into v_order_id from public.meyfoundry_orders
     where client_op_id = p_client_op_id;
    if v_order_id is not null then return v_order_id; end if;
  end if;
  select * into v_actor from public.meyfoundry_profiles where id = p_actor;
  if not found then raise exception 'actor profile not found'; end if;
  if auth.uid() is not null and v_actor.user_id is distinct from auth.uid() then
    raise exception 'actor does not own this session';
  end if;
  if coalesce(jsonb_array_length(p_lines), 0) = 0 then
    raise exception 'an order needs at least one material line';
  end if;
  v_code := 'MF-' || to_char(now(), 'YYYY') || '-'
    || lpad(nextval('public.meyfoundry_order_seq')::text, 3, '0');
  insert into public.meyfoundry_orders
    (code, item_id, hero_profile_id, created_by, title, status, note,
     client_op_id, status_history)
  values
    (v_code, p_item, p_hero, p_actor, p_title, 'design', coalesce(p_note, ''),
     p_client_op_id,
     jsonb_build_array(jsonb_build_object(
       'to', 'design', 'by', p_actor, 'at', now(), 'note', '')))
  returning id into v_order_id;
  for v_line in select value from jsonb_array_elements(p_lines) loop
    select * into v_material from public.meyfoundry_materials
     where id = (v_line ->> 'material_id')::uuid;
    if not found then raise exception 'material not found on order line'; end if;
    v_lot_cost := null;
    if v_line ->> 'lot_id' is not null then
      select unit_cost_cents into v_lot_cost from public.meyfoundry_lots
       where id = (v_line ->> 'lot_id')::uuid;
    end if;
    insert into public.meyfoundry_order_lines
      (order_id, material_id, lot_id, qty, unit_cost_cents)
    values
      (v_order_id, v_material.id,
       nullif(v_line ->> 'lot_id', '')::uuid,
       (v_line ->> 'qty')::numeric,
       coalesce(v_lot_cost, v_material.unit_cost_cents));
  end loop;
  return v_order_id;
end $$;

create or replace function public.meyfoundry_receive_lot(
  p_actor uuid, p_material uuid, p_lot_code text, p_qty numeric,
  p_unit_cost_cents integer, p_supplier text default '',
  p_note text default '', p_client_op_id text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor public.meyfoundry_profiles%rowtype;
  v_lot_id uuid;
begin
  if p_client_op_id is not null then
    select lot_id into v_lot_id from public.meyfoundry_ledger
     where client_op_id = p_client_op_id and kind = 'in';
    if v_lot_id is not null then return v_lot_id; end if;
  end if;
  select * into v_actor from public.meyfoundry_profiles where id = p_actor;
  if not found then raise exception 'actor profile not found'; end if;
  if auth.uid() is not null and v_actor.user_id is distinct from auth.uid() then
    raise exception 'actor does not own this session';
  end if;
  if v_actor.role <> 'forgemaster' then
    raise exception 'only a forgemaster receives stock';
  end if;
  insert into public.meyfoundry_lots
    (material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by)
  values
    (p_material, p_lot_code, coalesce(p_supplier, ''), p_qty,
     p_unit_cost_cents, coalesce(p_note, ''), p_actor)
  returning id into v_lot_id;
  insert into public.meyfoundry_ledger
    (material_id, lot_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id)
  values
    (p_material, v_lot_id, 'in', p_qty, p_unit_cost_cents,
     coalesce(p_note, ''), p_actor, p_client_op_id);
  if p_unit_cost_cents > 0 then
    update public.meyfoundry_materials
       set unit_cost_cents = p_unit_cost_cents where id = p_material;
  end if;
  return v_lot_id;
end $$;
