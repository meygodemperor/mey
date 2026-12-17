-- MeyFoundry seed part 2: materials, opening lots and their ledger
-- 'in' rows (parents before children: materials -> lots -> ledger).
-- Costs are cents per unit; opening stock is sized so the seeded
-- orders' reservations/consumptions (part 5) always cover.

insert into public.meyfoundry_materials (sku, name, unit, unit_cost_cents, reorder_threshold) values
  ('PLST-01', 'Plasteel plate', 'kg', 4200, 20),
  ('CRBN-01', 'Carbon weave', 'm', 8900, 10),
  ('TITN-01', 'Titanium rod', 'kg', 6400, 15),
  ('SRVO-01', 'Servo actuator', 'pc', 12500, 4),
  ('CELL-01', 'Power cell', 'pc', 7800, 5),
  ('KEVL-01', 'Aramid weave', 'm', 3600, 25),
  ('CER-01', 'Ceramic armour tile', 'pc', 950, 100),
  ('PCB-01', 'Control board', 'pc', 5400, 3)
on conflict (sku) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000001', m.id, 'PLST-2601', 'Harbour Metals', 240, 4100, 'Opening plasteel stock', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '21 days' from public.meyfoundry_materials m where m.sku = 'PLST-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000002', m.id, 'CRBN-2601', 'Weaveworks', 90, 8700, 'Opening carbon weave', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '18 days' from public.meyfoundry_materials m where m.sku = 'CRBN-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000003', m.id, 'TITN-2601', 'Harbour Metals', 120, 6300, 'Opening titanium stock', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '18 days' from public.meyfoundry_materials m where m.sku = 'TITN-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000004', m.id, 'SRVO-2601', 'Torque and Wilde', 18, 12200, 'Opening servo actuators', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '12 days' from public.meyfoundry_materials m where m.sku = 'SRVO-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000005', m.id, 'CELL-2601', 'Voltline', 40, 7600, 'Opening power cells', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '12 days' from public.meyfoundry_materials m where m.sku = 'CELL-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000006', m.id, 'KEVL-2601', 'Weaveworks', 160, 3500, 'Opening aramid weave', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '9 days' from public.meyfoundry_materials m where m.sku = 'KEVL-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000007', m.id, 'CER-2601', 'Kiln and Co', 600, 920, 'Opening ceramic tiles', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '9 days' from public.meyfoundry_materials m where m.sku = 'CER-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_lots (id, material_id, lot_code, supplier, qty_received, unit_cost_cents, note, received_by, received_at)
select 'b1000000-0000-4000-8000-000000000008', m.id, 'PCB-2601', 'Voltline', 24, 5300, 'Opening control boards', 'f00df00d-0000-4000-8000-0000000000a1', now() - interval '6 days' from public.meyfoundry_materials m where m.sku = 'PCB-01'
on conflict (material_id, lot_code) do nothing;

insert into public.meyfoundry_ledger (material_id, lot_id, kind, qty, unit_cost_cents, note, actor_id, client_op_id)
select l.material_id, l.id, 'in', l.qty_received, l.unit_cost_cents, l.note, l.received_by, 'seed-in-' || l.lot_code
from public.meyfoundry_lots l
on conflict (client_op_id) do nothing;
