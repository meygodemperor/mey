-- MeyFoundry seed part 4: the opening order book, with ledger moves
-- that match each status exactly (as the advance RPC would have left
-- them): delivered = reserve+consume, in_forge = reserve+consume,
-- reserved = reserve only, design = no moves. Codes are explicit;
-- the sequence is then parked past them so RPC codes never collide.

insert into public.meyfoundry_orders (id, code, item_id, hero_profile_id, created_by, title, status, status_by, status_at, status_history, client_op_id, last_client_op_id, created_at, updated_at)
select 'c1000000-0000-4000-8000-000000000001', 'MF-2026-001', i.id, 'f00df00d-0000-4000-8000-0000000000a2', 'f00df00d-0000-4000-8000-0000000000a2', 'Nightwatch suit — Juno patrol build', 'delivered', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '3 days',
  jsonb_build_array(
    jsonb_build_object('to','design','by','f00df00d-0000-4000-8000-0000000000a2','at', now() - interval '14 days','note',''),
    jsonb_build_object('to','reserved','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '13 days','note','Materials reserved'),
    jsonb_build_object('to','in_forge','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '10 days','note','On the bench'),
    jsonb_build_object('to','quality_check','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '4 days','note',''),
    jsonb_build_object('to','delivered','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '3 days','note','Passed QC, handed to Juno')),
  'seed-o1-create', 'seed-o1-deliver', now() - interval '14 days', now() - interval '3 days'
from public.meyfoundry_items i where i.slug = 'nightwatch-tactical-suit'
on conflict (code) do nothing;

insert into public.meyfoundry_orders (id, code, item_id, hero_profile_id, created_by, title, status, status_by, status_at, status_history, client_op_id, last_client_op_id, created_at, updated_at)
select 'c1000000-0000-4000-8000-000000000002', 'MF-2026-002', i.id, 'f00df00d-0000-4000-8000-0000000000a3', 'f00df00d-0000-4000-8000-0000000000a3', 'Servo exoframe — Tomas heavy-lift build', 'in_forge', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '1 day',
  jsonb_build_array(
    jsonb_build_object('to','design','by','f00df00d-0000-4000-8000-0000000000a3','at', now() - interval '8 days','note',''),
    jsonb_build_object('to','reserved','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '7 days','note','Materials reserved'),
    jsonb_build_object('to','in_forge','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '1 day','note','Actuators on the bench')),
  'seed-o2-create', 'seed-o2-forge', now() - interval '8 days', now() - interval '1 day'
from public.meyfoundry_items i where i.slug = 'servo-exoframe'
on conflict (code) do nothing;

insert into public.meyfoundry_orders (id, code, item_id, hero_profile_id, created_by, title, status, status_by, status_at, status_history, client_op_id, last_client_op_id, created_at, updated_at)
select 'c1000000-0000-4000-8000-000000000003', 'MF-2026-003', i.id, 'f00df00d-0000-4000-8000-0000000000a2', 'f00df00d-0000-4000-8000-0000000000a2', 'Myoelectric arm — Juno spare unit', 'reserved', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '2 days',
  jsonb_build_array(
    jsonb_build_object('to','design','by','f00df00d-0000-4000-8000-0000000000a2','at', now() - interval '5 days','note',''),
    jsonb_build_object('to','reserved','by','f00df00d-0000-4000-8000-0000000000a1','at', now() - interval '2 days','note','Materials reserved')),
  'seed-o3-create', 'seed-o3-reserve', now() - interval '5 days', now() - interval '2 days'
from public.meyfoundry_items i where i.slug = 'myoelectric-arm-unit'
on conflict (code) do nothing;

insert into public.meyfoundry_orders (id, code, item_id, hero_profile_id, created_by, title, status, status_by, status_at, status_history, client_op_id, last_client_op_id, created_at, updated_at)
select 'c1000000-0000-4000-8000-000000000004', 'MF-2026-004', i.id, 'f00df00d-0000-4000-8000-0000000000a4', 'f00df00d-0000-4000-8000-0000000000a4', 'Personal lift jetpack — Aya courier test', 'design', 'f00df00d-0000-4000-8000-0000000000a4', now() - interval '1 day',
  jsonb_build_array(jsonb_build_object('to','design','by','f00df00d-0000-4000-8000-0000000000a4','at', now() - interval '1 day','note','')),
  'seed-o4-create', null, now() - interval '1 day', now() - interval '1 day'
from public.meyfoundry_items i where i.slug = 'personal-lift-jetpack'
on conflict (code) do nothing;

insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000001', m.id, 'b1000000-0000-4000-8000-000000000001', 12, 4100 from public.meyfoundry_materials m where m.sku = 'PLST-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000001', m.id, 'b1000000-0000-4000-8000-000000000002', 6, 8700 from public.meyfoundry_materials m where m.sku = 'CRBN-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000002', m.id, 'b1000000-0000-4000-8000-000000000004', 4, 12200 from public.meyfoundry_materials m where m.sku = 'SRVO-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000002', m.id, 'b1000000-0000-4000-8000-000000000005', 2, 7600 from public.meyfoundry_materials m where m.sku = 'CELL-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000003', m.id, 'b1000000-0000-4000-8000-000000000008', 1, 5300 from public.meyfoundry_materials m where m.sku = 'PCB-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000003', m.id, 'b1000000-0000-4000-8000-000000000002', 2, 8700 from public.meyfoundry_materials m where m.sku = 'CRBN-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000004', m.id, 'b1000000-0000-4000-8000-000000000005', 3, 7600 from public.meyfoundry_materials m where m.sku = 'CELL-01'
on conflict (order_id, material_id) do nothing;
insert into public.meyfoundry_order_lines (order_id, material_id, lot_id, qty, unit_cost_cents)
select 'c1000000-0000-4000-8000-000000000004', m.id, 'b1000000-0000-4000-8000-000000000003', 5, 6300 from public.meyfoundry_materials m where m.sku = 'TITN-01'
on conflict (order_id, material_id) do nothing;

select setval('public.meyfoundry_order_seq', 5, false);
