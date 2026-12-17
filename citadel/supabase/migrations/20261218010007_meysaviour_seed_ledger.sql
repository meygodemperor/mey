-- MeySaviour seed ledger (FK order: deployments -> donations -> funding ->
-- expenditures). Every rand traces donation -> deployment -> spend:
-- raised R296,250.00; funded R210,000.00; spent R64,880.00.

insert into public.meysaviour_deployments
  (id, team_id, incident_id, role_label, status, deployed_at, returns_at, created_by) values
  ('5a130001-0001-4513-8513-000000000001', '5a120001-0001-4512-8512-000000000001',
    '5a110001-0001-4511-8511-000000000001', 'Swift-water rescue, flooded wards', 'onsite',
    now() - interval '2 days', null, 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a130002-0002-4513-8513-000000000002', '5a120002-0002-4512-8512-000000000002',
    '5a110001-0001-4511-8511-000000000001', 'Triage post, harbour clinics', 'onsite',
    now() - interval '2 days', null, 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a130003-0003-4513-8513-000000000003', '5a120003-0003-4512-8512-000000000003',
    '5a110002-0002-4511-8511-000000000002', 'Evacuation transport + supply shuttle', 'enroute',
    now() - interval '5 hours', null, 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a130004-0004-4513-8513-000000000004', '5a120004-0004-4512-8512-000000000004',
    '5a110003-0003-4511-8511-000000000003', 'Hall shelter for displaced households', 'complete',
    now() - interval '9 days', now() - interval '2 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a')
on conflict (id) do nothing;

insert into public.meysaviour_donations
  (id, reference, donor_label, amount_cents, method, received_at, recorded_by, note) values
  ('5a140001-0001-4514-8514-000000000001', 'DON-CT-0001', 'Anonymous logistics donor', 15000000, 'bank_receipt',
    now() - interval '2 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a', 'Winter storm appeal — first tranche.'),
  ('5a140002-0002-4514-8514-000000000002', 'DON-CT-0002', 'Harbourview staff collection', 4850000, 'bank_receipt',
    now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a', 'Staff collection, two depots combined.'),
  ('5a140003-0003-4514-8514-000000000003', 'DON-MD-0003', 'Medical supplies merchant match', 7500000, 'bank_receipt',
    now() - interval '2 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a', 'Matched funding for medical posts.'),
  ('5a140004-0004-4514-8514-000000000004', 'DON-GE-0004', 'Community fund (George)', 2275000, 'bank_receipt',
    now() - interval '9 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a', 'George warehouse fire households.')
on conflict (id) do nothing;

insert into public.meysaviour_deployment_funding
  (id, deployment_id, donation_id, allocated_cents, allocated_by, allocated_at) values
  ('5a150001-0001-4515-8515-000000000001', '5a130001-0001-4513-8513-000000000001',
    '5a140001-0001-4514-8514-000000000001', 12000000, 'd15ad15a-d15a-415a-815a-d15ad15ad15a', now() - interval '2 days'),
  ('5a150002-0002-4515-8515-000000000002', '5a130002-0002-4513-8513-000000000002',
    '5a140003-0003-4514-8514-000000000003', 4000000, 'd15ad15a-d15a-415a-815a-d15ad15ad15a', now() - interval '2 days'),
  ('5a150003-0003-4515-8515-000000000003', '5a130002-0002-4513-8513-000000000002',
    '5a140002-0002-4514-8514-000000000002', 1000000, 'd15ad15a-d15a-415a-815a-d15ad15ad15a', now() - interval '1 day'),
  ('5a150004-0004-4515-8515-000000000004', '5a130003-0003-4513-8513-000000000003',
    '5a140002-0002-4514-8514-000000000002', 2500000, 'd15ad15a-d15a-415a-815a-d15ad15ad15a', now() - interval '5 hours'),
  ('5a150005-0005-4515-8515-000000000005', '5a130004-0004-4513-8513-000000000004',
    '5a140004-0004-4514-8514-000000000004', 1500000, 'd15ad15a-d15a-415a-815a-d15ad15ad15a', now() - interval '9 days')
on conflict (id) do nothing;

insert into public.meysaviour_expenditures
  (id, deployment_id, amount_cents, category, description, receipt_ref, spent_at, recorded_by) values
  ('5a160001-0001-4516-8516-000000000001', '5a130001-0001-4513-8513-000000000001', 640000, 'fuel',
    'Boat and pump fuel, two days', 'RCT-1041', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a160002-0002-4516-8516-000000000002', '5a130001-0001-4513-8513-000000000001', 985000, 'food',
    'Hot meals for rescue crews and evacuated households', 'RCT-1048', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a160003-0003-4516-8516-000000000003', '5a130001-0001-4513-8513-000000000001', 1820000, 'equipment',
    'Pumps, ropes and waders replaced', 'RCT-1055', now() - interval '12 hours', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a160004-0004-4516-8516-000000000004', '5a130002-0002-4513-8513-000000000002', 1230000, 'medical',
    'Trauma kits and clinic consumables', 'RCT-1060', now() - interval '1 day', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a160005-0005-4516-8516-000000000005', '5a130002-0002-4513-8513-000000000002', 415000, 'transport',
    'Clinic shuttle fuel and driver subsistence', 'RCT-1063', now() - interval '12 hours', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a160006-0006-4516-8516-000000000006', '5a130004-0004-4513-8513-000000000004', 640000, 'shelter',
    'Hall hire, mattresses and bedding laundry', 'RCT-0912', now() - interval '6 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'),
  ('5a160007-0007-4516-8516-000000000007', '5a130004-0004-4513-8513-000000000004', 758000, 'food',
    'Three days of meals for sheltered households', 'RCT-0919', now() - interval '5 days', 'd15ad15a-d15a-415a-815a-d15ad15ad15a')
on conflict (id) do nothing;
