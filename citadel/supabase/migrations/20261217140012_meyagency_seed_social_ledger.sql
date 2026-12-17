-- MeyAgency seed society + market history: signings, crews, in-flight
-- acceptances (one quorum-half-done: the forge quest awaits its
-- participant confirm), escrowed stakes, faucet grants, and the settled
-- mural-quest history (pool 60, winners 40 -> payouts 45 + 15, mint 70).

insert into public.meyagency_signings (id, agency_id, hero_id, note, status) values
  ('aa6a0401-0401-4401-8401-000000000401', 'aa6a0001-0001-4001-8001-000000000001', 'aa6a0003-0003-4003-8003-000000000003', 'Founding hero of Harborlight.', 'signed'),
  ('aa6a0402-0402-4402-8402-000000000402', 'aa6a0001-0001-4001-8001-000000000001', 'aa6a0010-0010-4010-8010-000000000010', 'Harbour market desk.', 'signed'),
  ('aa6a0403-0403-4403-8403-000000000403', 'aa6a0002-0002-4002-8002-000000000002', 'aa6a0011-0011-4011-8011-000000000011', 'Forge crew captain.', 'signed'),
  ('aa6a0404-0404-4404-8404-000000000404', 'aa6a0002-0002-4002-8002-000000000002', 'aa6a0014-0014-4014-8014-000000000014', 'Signals runner — trial signing.', 'pending'),
  ('aa6a0405-0405-4405-8405-000000000405', 'aa6a0001-0001-4001-8001-000000000001', 'aa6a0015-0015-4015-8015-000000000015', 'Night lane watch.', 'pending')
on conflict (agency_id, hero_id) do nothing;

insert into public.meyagency_crews (id, name, captain_id, quest_id, motto) values
  ('aa6a0501-0501-4501-8501-000000000501', 'Ember Crew', 'aa6a0003-0003-4003-8003-000000000003',
    'aa6a0204-0204-4204-8204-000000000204', 'First up the mountain, first to the fire.'),
  ('aa6a0502-0502-4502-8502-000000000502', 'Forge Hands', 'aa6a0011-0011-4011-8011-000000000011',
    'aa6a0205-0205-4205-8205-000000000205', 'Cold forge, hot proof.')
on conflict (id) do nothing;

insert into public.meyagency_crew_members (crew_id, profile_id, role) values
  ('aa6a0501-0501-4501-8501-000000000501', 'aa6a0003-0003-4003-8003-000000000003', 'captain'),
  ('aa6a0501-0501-4501-8501-000000000501', 'aa6a0013-0013-4013-8013-000000000013', 'member'),
  ('aa6a0501-0501-4501-8501-000000000501', 'aa6a0014-0014-4014-8014-000000000014', 'member'),
  ('aa6a0502-0502-4502-8502-000000000502', 'aa6a0011-0011-4011-8011-000000000011', 'captain'),
  ('aa6a0502-0502-4502-8502-000000000502', 'aa6a0015-0015-4015-8015-000000000015', 'member'),
  ('aa6a0502-0502-4502-8502-000000000502', 'aa6a0012-0012-4012-8012-000000000012', 'member')
on conflict (crew_id, profile_id) do nothing;

insert into public.meyagency_acceptances (id, quest_id, hero_id, status, progress_note, submitted_at) values
  ('aa6a0601-0601-4601-8601-000000000601', 'aa6a0202-0202-4202-8202-000000000202',
    'aa6a0003-0003-4003-8003-000000000003', 'active', 'Lantern run traced; half the route lit.', null),
  ('aa6a0602-0602-4602-8602-000000000602', 'aa6a0205-0205-4205-8205-000000000205',
    'aa6a0011-0011-4011-8011-000000000011', 'submitted', 'Billet stamped. Awaiting participant confirm to close quorum.',
    now() - interval '3 hours'),
  ('aa6a0603-0603-4603-8603-000000000603', 'aa6a0206-0206-4206-8206-000000000206',
    'aa6a0012-0012-4012-8012-000000000012', 'completed', 'Unveiled at dusk with the crew.',
    now() - interval '2 days'),
  ('aa6a0604-0604-4604-8604-000000000604', 'aa6a0204-0204-4204-8204-000000000204',
    'aa6a0013-0013-4013-8013-000000000013', 'active', 'Beacon reached; fire not yet raised.', null)
on conflict (quest_id, hero_id) do nothing;

update public.meyagency_acceptances
   set completed_at = now() - interval '2 days'
 where id = 'aa6a0603-0603-4603-8603-000000000603';

insert into public.meyagency_objective_checks (acceptance_id, objective_id, checked_by) values
  ('aa6a0601-0601-4601-8601-000000000601', 'aa6a0304-0304-4304-8304-000000000304', 'aa6a0003-0003-4003-8003-000000000003'),
  ('aa6a0601-0601-4601-8601-000000000601', 'aa6a0305-0305-4305-8305-000000000305', 'aa6a0003-0003-4003-8003-000000000003'),
  ('aa6a0602-0602-4602-8602-000000000602', 'aa6a0313-0313-4313-8313-000000000313', 'aa6a0011-0011-4011-8011-000000000011'),
  ('aa6a0602-0602-4602-8602-000000000602', 'aa6a0314-0314-4314-8314-000000000314', 'aa6a0011-0011-4011-8011-000000000011'),
  ('aa6a0602-0602-4602-8602-000000000602', 'aa6a0315-0315-4315-8315-000000000315', 'aa6a0011-0011-4011-8011-000000000011'),
  ('aa6a0603-0603-4603-8603-000000000603', 'aa6a0316-0316-4316-8316-000000000316', 'aa6a0012-0012-4012-8012-000000000012'),
  ('aa6a0603-0603-4603-8603-000000000603', 'aa6a0317-0317-4317-8317-000000000317', 'aa6a0012-0012-4012-8012-000000000012'),
  ('aa6a0603-0603-4603-8603-000000000603', 'aa6a0318-0318-4318-8318-000000000318', 'aa6a0012-0012-4012-8012-000000000012'),
  ('aa6a0604-0604-4604-8604-000000000604', 'aa6a0310-0310-4310-8310-000000000310', 'aa6a0013-0013-4013-8013-000000000013')
on conflict (acceptance_id, objective_id) do nothing;

insert into public.meyagency_attestations (id, acceptance_id, attester_id, kind) values
  ('aa6a0701-0701-4701-8701-000000000701', 'aa6a0602-0602-4602-8602-000000000602',
    'aa6a0002-0002-4002-8002-000000000002', 'owner'),
  ('aa6a0702-0702-4702-8702-000000000702', 'aa6a0603-0603-4603-8603-000000000603',
    'aa6a0002-0002-4002-8002-000000000002', 'owner'),
  ('aa6a0703-0703-4703-8703-000000000703', 'aa6a0603-0603-4603-8603-000000000603',
    'aa6a0012-0012-4012-8012-000000000012', 'participant')
on conflict (acceptance_id, kind) do nothing;

insert into public.meyagency_stakes (id, quest_id, profile_id, side, points, status) values
  ('aa6a0801-0801-4801-8801-000000000801', 'aa6a0201-0201-4201-8201-000000000201',
    'aa6a0015-0015-4015-8015-000000000015', 'failed', 35, 'escrowed'),
  ('aa6a0802-0802-4802-8802-000000000802', 'aa6a0204-0204-4204-8204-000000000204',
    'aa6a0010-0010-4010-8010-000000000010', 'completed', 40, 'escrowed'),
  ('aa6a0803-0803-4803-8803-000000000803', 'aa6a0204-0204-4204-8204-000000000204',
    'aa6a0015-0015-4015-8015-000000000015', 'failed', 25, 'escrowed'),
  ('aa6a0804-0804-4804-8804-000000000804', 'aa6a0204-0204-4204-8204-000000000204',
    'aa6a0014-0014-4014-8014-000000000014', 'completed', 15, 'escrowed'),
  ('aa6a0805-0805-4805-8805-000000000805', 'aa6a0205-0205-4205-8205-000000000205',
    'aa6a0003-0003-4003-8003-000000000003', 'completed', 30, 'escrowed'),
  ('aa6a0806-0806-4806-8806-000000000806', 'aa6a0205-0205-4205-8205-000000000205',
    'aa6a0013-0013-4013-8013-000000000013', 'completed', 50, 'escrowed'),
  ('aa6a0807-0807-4807-8807-000000000807', 'aa6a0205-0205-4205-8205-000000000205',
    'aa6a0010-0010-4010-8010-000000000010', 'failed', 20, 'escrowed'),
  ('aa6a0808-0808-4808-8808-000000000808', 'aa6a0206-0206-4206-8206-000000000206',
    'aa6a0011-0011-4011-8011-000000000011', 'completed', 30, 'won'),
  ('aa6a0809-0809-4809-8809-000000000809', 'aa6a0206-0206-4206-8206-000000000206',
    'aa6a0015-0015-4015-8015-000000000015', 'failed', 20, 'lost'),
  ('aa6a0810-0810-4810-8810-000000000810', 'aa6a0206-0206-4206-8206-000000000206',
    'aa6a0014-0014-4014-8014-000000000014', 'completed', 10, 'won')
on conflict (quest_id, profile_id) do nothing;

insert into public.meyagency_settlements (id, quest_id, outcome, settled_by, pool_total, winners_pool, payout_total) values
  ('aa6a0901-0901-4901-8901-000000000901', 'aa6a0206-0206-4206-8206-000000000206',
    'completed', 'aa6a0002-0002-4002-8002-000000000002', 60, 40, 60)
on conflict (quest_id) do nothing;

insert into public.meyagency_ledger (id, profile_id, kind, points, quest_id, stake_id, note, created_at) values
  ('aa6a0a01-0a01-4a01-8a01-000000000a01', 'aa6a0001-0001-4001-8001-000000000001', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a02-0a02-4a02-8a02-000000000a02', 'aa6a0002-0002-4002-8002-000000000002', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a03-0a03-4a03-8a03-000000000a03', 'aa6a0003-0003-4003-8003-000000000003', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a04-0a04-4a04-8a04-000000000a04', 'aa6a0010-0010-4010-8010-000000000010', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a05-0a05-4a05-8a05-000000000a05', 'aa6a0011-0011-4011-8011-000000000011', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a06-0a06-4a06-8a06-000000000a06', 'aa6a0012-0012-4012-8012-000000000012', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a07-0a07-4a07-8a07-000000000a07', 'aa6a0013-0013-4013-8013-000000000013', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a08-0a08-4a08-8a08-000000000a08', 'aa6a0014-0014-4014-8014-000000000014', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0a09-0a09-4a09-8a09-000000000a09', 'aa6a0015-0015-4015-8015-000000000015', 'grant', 500, null, null, 'Welcome grant — Ember Season faucet', now() - interval '3 days'),
  ('aa6a0b01-0b01-4b01-8b01-000000000b01', 'aa6a0015-0015-4015-8015-000000000015', 'stake', -35, 'aa6a0201-0201-4201-8201-000000000201', 'aa6a0801-0801-4801-8801-000000000801', 'Escrow: 35 pts on failed', now() - interval '1 day'),
  ('aa6a0b02-0b02-4b02-8b02-000000000b02', 'aa6a0010-0010-4010-8010-000000000010', 'stake', -40, 'aa6a0204-0204-4204-8204-000000000204', 'aa6a0802-0802-4802-8802-000000000802', 'Escrow: 40 pts on completed', now() - interval '1 day'),
  ('aa6a0b03-0b03-4b03-8b03-000000000b03', 'aa6a0015-0015-4015-8015-000000000015', 'stake', -25, 'aa6a0204-0204-4204-8204-000000000204', 'aa6a0803-0803-4803-8803-000000000803', 'Escrow: 25 pts on failed', now() - interval '1 day'),
  ('aa6a0b04-0b04-4b04-8b04-000000000b04', 'aa6a0014-0014-4014-8014-000000000014', 'stake', -15, 'aa6a0204-0204-4204-8204-000000000204', 'aa6a0804-0804-4804-8804-000000000804', 'Escrow: 15 pts on completed', now() - interval '1 day'),
  ('aa6a0b05-0b05-4b05-8b05-000000000b05', 'aa6a0003-0003-4003-8003-000000000003', 'stake', -30, 'aa6a0205-0205-4205-8205-000000000205', 'aa6a0805-0805-4805-8805-000000000805', 'Escrow: 30 pts on completed', now() - interval '5 hours'),
  ('aa6a0b06-0b06-4b06-8b06-000000000b06', 'aa6a0013-0013-4013-8013-000000000013', 'stake', -50, 'aa6a0205-0205-4205-8205-000000000205', 'aa6a0806-0806-4806-8806-000000000806', 'Escrow: 50 pts on completed', now() - interval '5 hours'),
  ('aa6a0b07-0b07-4b07-8b07-000000000b07', 'aa6a0010-0010-4010-8010-000000000010', 'stake', -20, 'aa6a0205-0205-4205-8205-000000000205', 'aa6a0807-0807-4807-8807-000000000807', 'Escrow: 20 pts on failed', now() - interval '5 hours'),
  ('aa6a0b08-0b08-4b08-8b08-000000000b08', 'aa6a0011-0011-4011-8011-000000000011', 'stake', -30, 'aa6a0206-0206-4206-8206-000000000206', 'aa6a0808-0808-4808-8808-000000000808', 'Escrow: 30 pts on completed', now() - interval '2 days'),
  ('aa6a0b09-0b09-4b09-8b09-000000000b09', 'aa6a0015-0015-4015-8015-000000000015', 'stake', -20, 'aa6a0206-0206-4206-8206-000000000206', 'aa6a0809-0809-4809-8809-000000000809', 'Escrow: 20 pts on failed', now() - interval '2 days'),
  ('aa6a0b10-0b10-4b10-8b10-000000000b10', 'aa6a0014-0014-4014-8014-000000000014', 'stake', -10, 'aa6a0206-0206-4206-8206-000000000206', 'aa6a0810-0810-4810-8810-000000000810', 'Escrow: 10 pts on completed', now() - interval '2 days'),
  ('aa6a0b11-0b11-4b11-8b11-000000000b11', 'aa6a0011-0011-4011-8011-000000000011', 'payout', 45, 'aa6a0206-0206-4206-8206-000000000206', 'aa6a0808-0808-4808-8808-000000000808', 'Won: 30 pts on completed paid 45', now() - interval '2 days'),
  ('aa6a0b12-0b12-4b12-8b12-000000000b12', 'aa6a0014-0014-4014-8014-000000000014', 'payout', 15, 'aa6a0206-0206-4206-8206-000000000206', 'aa6a0810-0810-4810-8810-000000000810', 'Won: 10 pts on completed paid 15', now() - interval '2 days'),
  ('aa6a0b13-0b13-4b13-8b13-000000000b13', 'aa6a0012-0012-4012-8012-000000000012', 'mint', 70, 'aa6a0206-0206-4206-8206-000000000206', null, 'Quest reward: Depot door mural marathon', now() - interval '2 days')
on conflict (id) do nothing;
