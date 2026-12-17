-- MeySaviour seed shelters/stock/reviews (FK order: shelters -> movements,
-- stock items -> movements, reviews last). Occupancy derives from sums:
-- Central Depot Shelter 300/400, Durban South Hall 96/250, George Hall 0/120.

insert into public.meysaviour_shelters (id, name, area_name, capacity_beds, facilities, contact_label) values
  ('5a170001-0001-4517-8517-000000000001', 'Cape Town Central Depot Shelter', 'Cape Town, Western Cape', 400,
    'Showers, clinic corner, charging points', 'Depot desk, ext. 12'),
  ('5a170002-0002-4517-8517-000000000002', 'Durban South Hall', 'Durban, KwaZulu-Natal', 250,
    'Hall beds, ablution block, kitchen point', 'Hall warden'),
  ('5a170003-0003-4517-8517-000000000003', 'George Community Hall', 'George, Western Cape', 120,
    'Basic hall shelter, closed after fire response', 'Community hall office')
on conflict (id) do nothing;

insert into public.meysaviour_shelter_movements (id, shelter_id, delta_beds, reason, moved_at, recorded_by) values
  ('5a190001-0001-4519-8519-000000000001', '5a170001-0001-4517-8517-000000000001', 180, 'Intake from flooded wards', now() - interval '2 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a190002-0002-4519-8519-000000000002', '5a170001-0001-4517-8517-000000000001', 120, 'Transfer in from harbour clinic floor', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a190003-0003-4519-8519-000000000003', '5a170002-0002-4517-8517-000000000002', 96, 'Riverbank households, first night', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a190004-0004-4519-8519-000000000004', '5a170003-0003-4517-8517-000000000003', 85, 'Displaced shop-staff households', now() - interval '8 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a190005-0005-4519-8519-000000000005', '5a170003-0003-4517-8517-000000000003', -85, 'Households rehoused; hall handed back', now() - interval '2 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a')
on conflict (id) do nothing;

insert into public.meysaviour_stock_items (id, name, unit, opening_qty, reorder_level) values
  ('5a180001-0001-4518-8518-000000000001', 'Bottled drinking water', 'litres', 20000, 5000),
  ('5a180002-0002-4518-8518-000000000002', 'Blankets', 'units', 900, 200),
  ('5a180003-0003-4518-8518-000000000003', 'Trauma medical kits', 'kits', 140, 40),
  ('5a180004-0004-4518-8518-000000000004', 'Dry food parcels', 'parcels', 1200, 300)
on conflict (id) do nothing;

insert into public.meysaviour_stock_movements (id, item_id, shelter_id, delta_qty, reason, moved_at, recorded_by) values
  ('5a1a0001-0001-451a-851a-000000000001', '5a180001-0001-4518-8518-000000000001', '5a170001-0001-4517-8517-000000000001', -6500, 'Issued to shelter water points', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a1a0002-0002-451a-851a-000000000002', '5a180001-0001-4518-8518-000000000001', '5a170002-0002-4517-8517-000000000002', -3200, 'Bowser fill, Durban hall', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a1a0003-0003-451a-851a-000000000003', '5a180002-0002-4518-8518-000000000002', '5a170001-0001-4517-8517-000000000001', -310, 'Beds issued at intake', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a1a0004-0004-451a-851a-000000000004', '5a180003-0003-4518-8518-000000000003', null, -38, 'Issued to Medical Two triage post', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a1a0005-0005-451a-851a-000000000005', '5a180004-0004-4518-8518-000000000004', '5a170002-0002-4517-8517-000000000002', -275, 'Household parcels, riverbank streets', now() - interval '20 hours', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a1a0006-0006-451a-851a-000000000006', '5a180004-0004-4518-8518-000000000004', null, 500, 'Donated parcels received into depot cage', now() - interval '2 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a')
on conflict (id) do nothing;

insert into public.meysaviour_reviews
  (id, incident_id, author_user_id, author_label, effectiveness, summary, lessons, filed_at) values
  ('5a1c0001-0001-451c-851c-000000000001', '5a110003-0003-4511-8511-000000000003',
    'd15ad15a-d15a-415a-815a-d15ad15ad15a', 'Naledi K. (coordinator)', 4,
    'Hall shelter stood up within four hours; all 85 residents placed the same evening and rehoused within a week.',
    'Pre-agree hall keys and a bedding cache list with the municipality before the next fire season; stock list worked first time.',
    now() - interval '2 days'),
  ('5a1c0002-0002-451c-851c-000000000002', '5a110005-0005-4511-8511-000000000005',
    'd15ad15a-d15a-415a-815a-d15ad15ad15a', 'Naledi K. (coordinator)', 5,
    'Weekend shelter + repair handout closed cleanly; ledger reconciled to the cent.',
    'Keep the one-page household intake form; it halved queue time versus the previous response.',
    now() - interval '14 days')
on conflict (id) do nothing;
