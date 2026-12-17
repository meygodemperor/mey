-- MeyFoundry commission guard: a hero commissions only for THEMSELVES.
-- Commissioning in another hero's name requires the forgemaster acting
-- with the explicit p_on_behalf flag (the workshop UI's on-behalf
-- checkbox) — closing the commission-in-another's-name hole while
-- keeping the legitimate forgemaster-on-behalf path. The old 7-arg
-- signature is dropped and replaced (named-arg callers unaffected).

drop function if exists public.meyfoundry_create_order(
  uuid, uuid, uuid, text, jsonb, text, text);

create function public.meyfoundry_create_order(
  p_actor uuid, p_hero uuid, p_item uuid, p_title text,
  p_lines jsonb, p_client_op_id text, p_note text default '',
  p_on_behalf boolean default false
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
  if p_hero is distinct from p_actor
     and not (v_actor.role = 'forgemaster' and coalesce(p_on_behalf, false)) then
    raise exception 'heroes commission only for themselves (forgemaster-on-behalf needs the explicit flag)';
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

notify pgrst, 'reload schema';
