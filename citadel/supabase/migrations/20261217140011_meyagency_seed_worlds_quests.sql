-- MeyAgency seed worlds + quests. Three live worlds (Harborlight City,
-- Emberwood Trail, Foundry District), six quests with objectives and
-- Commons cover queries. One quest (mural marathon) is already
-- completed; its market history lands in the next migration.

insert into public.meyagency_worlds (id, owner_id, name, tagline, description, commons_query, status) values
  ('aa6a0101-0101-4101-8101-000000000101', 'aa6a0001-0001-4001-8001-000000000001',
    'Harborlight City', 'A harbour town that plays for real points',
    'Quests stitched through one working harbour — bell towers, lanes, night markets. Every landmark is a game piece.',
    'Cape Town harbour aerial', 'live'),
  ('aa6a0102-0102-4102-8102-000000000102', 'aa6a0001-0001-4001-8001-000000000001',
    'Emberwood Trail', 'Mountain quests at altitude',
    'Fynbos trails, signal platforms and tide lines. Bring boots; the market prices the weather.',
    'Table Mountain fynbos trail', 'live'),
  ('aa6a0103-0103-4103-8103-000000000103', 'aa6a0002-0002-4002-8002-000000000002',
    'Foundry District', 'Make things, prove you made them',
    'Forges, depots and mural walls. Proof here is physical: attest it or it did not happen.',
    'Woodstock Cape Town street art', 'live')
on conflict (id) do nothing;

insert into public.meyagency_quests
  (id, world_id, owner_id, title, brief, place, lat, lng, reward_points, status, outcome, commons_query) values
  ('aa6a0201-0201-4201-8201-000000000201', 'aa6a0101-0101-4101-8101-000000000101',
    'aa6a0001-0001-4001-8001-000000000001', 'Ring the storm bells',
    'The harbour drill is due. Climb the bell tower, read the signal board, ring the storm pattern.',
    'V&A Waterfront, Cape Town', -33.9036, 18.4190, 80, 'open', null, 'Cape Town harbour boats'),
  ('aa6a0202-0202-4202-8202-000000000202', 'aa6a0101-0101-4101-8101-000000000101',
    'aa6a0001-0001-4001-8001-000000000001', 'Lanterns of the Bo-Kaap lane',
    'Walk the coloured lane at dusk and light its lantern run end to end before the call to prayer.',
    'Wale Street, Bo-Kaap', -33.9219, 18.4165, 60, 'open', null, 'Bo-Kaap colorful houses'),
  ('aa6a0203-0203-4203-8203-000000000203', 'aa6a0102-0102-4102-8102-000000000102',
    'aa6a0001-0001-4001-8001-000000000001', 'Muizenberg tide-line sweep',
    'Low water is the deadline. Sweep the tide line, bag the flotsam, log it with the lifeguard hut.',
    'Muizenberg Beach, Cape Town', -34.1058, 18.4677, 100, 'open', null, 'Muizenberg beach huts'),
  ('aa6a0204-0204-4204-8204-000000000204', 'aa6a0102-0102-4102-8102-000000000102',
    'aa6a0001-0001-4001-8001-000000000001', 'Signal fires on Kloof Nek',
    'Raise the beacon fires on Kloof Nek in sequence so the valley crew can read the old coastal code.',
    'Kloof Nek, Table Mountain', -33.9470, 18.3970, 120, 'in_play', null, 'Table Mountain Cape Town'),
  ('aa6a0205-0205-4205-8205-000000000205', 'aa6a0103-0103-4103-8103-000000000103',
    'aa6a0002-0002-4002-8002-000000000002', 'Re-light the Woodstock forge',
    'Clear the forge mouth, kindle the hearth to working heat and stamp the first billet. Owner attested; participant confirm pending.',
    'Foundry Court, Woodstock', -33.9230, 18.4469, 150, 'in_play', null, 'Woodstock industrial Cape Town'),
  ('aa6a0206-0206-4206-8206-000000000206', 'aa6a0103-0103-4103-8103-000000000103',
    'aa6a0002-0002-4002-8002-000000000002', 'Depot door mural marathon',
    'One depot door, one wall-sized mural, one sitting. Completed and settled in Ember Season.',
    'Promenade wall, Sea Point', -33.9130, 18.3840, 70, 'completed', 'completed', 'Sea Point promenade Cape Town')
on conflict (id) do nothing;

insert into public.meyagency_objectives (id, quest_id, label, sort) values
  ('aa6a0301-0301-4301-8301-000000000301', 'aa6a0201-0201-4201-8201-000000000201', 'Reach the bell tower platform', 1),
  ('aa6a0302-0302-4302-8302-000000000302', 'aa6a0201-0201-4201-8201-000000000201', 'Read the harbour signal board', 2),
  ('aa6a0303-0303-4303-8303-000000000303', 'aa6a0201-0201-4201-8201-000000000201', 'File the drill report with the harbourmaster', 3),
  ('aa6a0304-0304-4304-8304-000000000304', 'aa6a0202-0202-4202-8202-000000000202', 'Trace the lane''s full lantern run', 1),
  ('aa6a0305-0305-4305-8305-000000000305', 'aa6a0202-0202-4202-8202-000000000202', 'Light every lantern on the route', 2),
  ('aa6a0306-0306-4306-8306-000000000306', 'aa6a0202-0202-4202-8202-000000000202', 'Photograph the lit lane for the world board', 3),
  ('aa6a0307-0307-4307-8307-000000000307', 'aa6a0203-0203-4203-8203-000000000203', 'Walk the tide line at low water', 1),
  ('aa6a0308-0308-4308-8308-000000000308', 'aa6a0203-0203-4203-8203-000000000203', 'Bag the flotsam by the slipway', 2),
  ('aa6a0309-0309-4309-8309-000000000309', 'aa6a0203-0203-4203-8203-000000000203', 'Log the sweep with the lifeguard hut', 3),
  ('aa6a0310-0310-4310-8310-000000000310', 'aa6a0204-0204-4204-8204-000000000204', 'Climb to the Kloof Nek beacon', 1),
  ('aa6a0311-0311-4311-8311-000000000311', 'aa6a0204-0204-4204-8204-000000000204', 'Raise the signal fire safely', 2),
  ('aa6a0312-0312-4312-8312-000000000312', 'aa6a0204-0204-4204-8204-000000000204', 'Signal the valley crew in the old code', 3),
  ('aa6a0313-0313-4313-8313-000000000313', 'aa6a0205-0205-4205-8205-000000000205', 'Clear the forge mouth', 1),
  ('aa6a0314-0314-4314-8314-000000000314', 'aa6a0205-0205-4205-8205-000000000205', 'Fuel and kindle the hearth', 2),
  ('aa6a0315-0315-4315-8315-000000000315', 'aa6a0205-0205-4205-8205-000000000205', 'Stamp the first billet', 3),
  ('aa6a0316-0316-4316-8316-000000000316', 'aa6a0206-0206-4206-8206-000000000206', 'Sketch the depot door elevation', 1),
  ('aa6a0317-0317-4317-8317-000000000317', 'aa6a0206-0206-4206-8206-000000000206', 'Prime and paint the mural', 2),
  ('aa6a0318-0318-4318-8318-000000000318', 'aa6a0206-0206-4206-8206-000000000206', 'Unveil it with the crew', 3)
on conflict (id) do nothing;
