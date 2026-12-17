-- MeyFoundry seed part 5: ledger moves matching part 4 statuses +
-- opening loadouts. Moves mirror the advance RPC exactly (reserve at
-- reservation, consume at forge start, cost snapshot from the line).
-- Loadout parents (heroes, items) exist from parts 1/3 — FK order kept.

insert into public.meyfoundry_ledger (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id, created_at)
select l.material_id, l.lot_id, 'c1000000-0000-4000-8000-000000000001', 'reserve', l.qty, l.unit_cost_cents, 'Seeded reservation', 'f00df00d-0000-4000-8000-0000000000a1', 'seed-o1-reserve:' || l.material_id || ':reserve', now() - interval '13 days'
from public.meyfoundry_order_lines l where l.order_id = 'c1000000-0000-4000-8000-000000000001'
on conflict (client_op_id) do nothing;
insert into public.meyfoundry_ledger (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id, created_at)
select l.material_id, l.lot_id, 'c1000000-0000-4000-8000-000000000001', 'consume', l.qty, l.unit_cost_cents, 'Seeded build consumption', 'f00df00d-0000-4000-8000-0000000000a1', 'seed-o1-forge:' || l.material_id || ':consume', now() - interval '10 days'
from public.meyfoundry_order_lines l where l.order_id = 'c1000000-0000-4000-8000-000000000001'
on conflict (client_op_id) do nothing;
insert into public.meyfoundry_ledger (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id, created_at)
select l.material_id, l.lot_id, 'c1000000-0000-4000-8000-000000000002', 'reserve', l.qty, l.unit_cost_cents, 'Seeded reservation', 'f00df00d-0000-4000-8000-0000000000a1', 'seed-o2-reserve:' || l.material_id || ':reserve', now() - interval '7 days'
from public.meyfoundry_order_lines l where l.order_id = 'c1000000-0000-4000-8000-000000000002'
on conflict (client_op_id) do nothing;
insert into public.meyfoundry_ledger (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id, created_at)
select l.material_id, l.lot_id, 'c1000000-0000-4000-8000-000000000002', 'consume', l.qty, l.unit_cost_cents, 'Seeded build consumption', 'f00df00d-0000-4000-8000-0000000000a1', 'seed-o2-forge:' || l.material_id || ':consume', now() - interval '1 day'
from public.meyfoundry_order_lines l where l.order_id = 'c1000000-0000-4000-8000-000000000002'
on conflict (client_op_id) do nothing;
insert into public.meyfoundry_ledger (material_id, lot_id, order_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id, created_at)
select l.material_id, l.lot_id, 'c1000000-0000-4000-8000-000000000003', 'reserve', l.qty, l.unit_cost_cents, 'Seeded reservation', 'f00df00d-0000-4000-8000-0000000000a1', 'seed-o3-reserve:' || l.material_id || ':reserve', now() - interval '2 days'
from public.meyfoundry_order_lines l where l.order_id = 'c1000000-0000-4000-8000-000000000003'
on conflict (client_op_id) do nothing;

insert into public.meyfoundry_loadouts (id, hero_profile_id, created_by, name, note) values
  ('c2000000-0000-4000-8000-000000000001', 'f00df00d-0000-4000-8000-0000000000a2', 'f00df00d-0000-4000-8000-0000000000a2', 'Patrol loadout', 'Night patrol kit for Juno.'),
  ('c2000000-0000-4000-8000-000000000002', 'f00df00d-0000-4000-8000-0000000000a3', 'f00df00d-0000-4000-8000-0000000000a3', 'Heavy lift loadout', 'Rubble work kit for Tomas.'),
  ('c2000000-0000-4000-8000-000000000003', 'f00df00d-0000-4000-8000-0000000000a4', 'f00df00d-0000-4000-8000-0000000000a4', 'Courier loadout', 'Fast delivery kit for Aya.')
on conflict (hero_profile_id, name) do nothing;

insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000001', i.id, 'worn', 1, 'f00df00d-0000-4000-8000-0000000000a2' from public.meyfoundry_items i where i.slug = 'nightwatch-tactical-suit'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000001', i.id, 'worn', 1, 'f00df00d-0000-4000-8000-0000000000a2' from public.meyfoundry_items i where i.slug = 'myoelectric-arm-unit'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000001', i.id, 'carried', 1, 'f00df00d-0000-4000-8000-0000000000a2' from public.meyfoundry_items i where i.slug = 'wing-cap-glide-rig'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000001', i.id, 'stowed', 1, 'f00df00d-0000-4000-8000-0000000000a2' from public.meyfoundry_items i where i.slug = 'foundry-weld-helmet'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000002', i.id, 'worn', 1, 'f00df00d-0000-4000-8000-0000000000a3' from public.meyfoundry_items i where i.slug = 'servo-exoframe'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000002', i.id, 'carried', 1, 'f00df00d-0000-4000-8000-0000000000a3' from public.meyfoundry_items i where i.slug = 'carbon-weave-flight-cape'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000003', i.id, 'worn', 1, 'f00df00d-0000-4000-8000-0000000000a4' from public.meyfoundry_items i where i.slug = 'personal-lift-jetpack'
on conflict (loadout_id, item_id, slot) do nothing;
insert into public.meyfoundry_loadout_items (loadout_id, item_id, slot, qty, assigned_by)
select 'c2000000-0000-4000-8000-000000000003', i.id, 'carried', 1, 'f00df00d-0000-4000-8000-0000000000a4' from public.meyfoundry_items i where i.slug = 'wing-cap-glide-rig'
on conflict (loadout_id, item_id, slot) do nothing;
