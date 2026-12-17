-- meyparadise seed part 1: demo seats, the owner's seeded demo home,
-- its room grid, devices, and user-logged readings.
-- FK order: profiles -> homes -> members/rooms -> devices -> readings.
-- Auth users are created by meyparadise/scripts/seed-auth.mjs with the
-- same fixed ids (owner a1a1…, member b2b2…); profiles link to them.
insert into public.meyparadise_profiles (id, user_id, slug, display_name, role) values
  ('9a11ce00-0000-4000-8000-000000000001', 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', 'owner', 'Home Owner', 'owner'),
  ('9a11ce00-0000-4000-8000-000000000002', 'b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2', 'member', 'Household Member', 'member')
on conflict (id) do nothing;

insert into public.meyparadise_homes (id, owner_profile_id, name, city, country, blurb, tariff_cents_per_kwh) values (
  '9a11ce00-0000-4000-8000-000000000010',
  '9a11ce00-0000-4000-8000-000000000001',
  'Paradise Citadel — the seeded demo home',
  'Cape Town', 'South Africa',
  'The owner''s seeded demo home. Every device state and reading here was entered by hand and labelled as such — MeyCitadelOS has no sensors of its own.',
  300
) on conflict (id) do nothing;

insert into public.meyparadise_home_members (id, home_id, profile_id, role) values
  ('9a11ce00-0000-4000-8000-000000000011', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000001', 'owner'),
  ('9a11ce00-0000-4000-8000-000000000012', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000002', 'member')
on conflict (id) do nothing;

-- Room grid (3 cols): Hall | Kitchen | Study / Bedroom | Garden Court.
insert into public.meyparadise_rooms (id, home_id, name, kind, level, grid_x, grid_y, grid_w, grid_h, sort) values
  ('9a11ce00-0000-4000-8000-000000000020', '9a11ce00-0000-4000-8000-000000000010', 'Hall', 'entry hall', 'ground', 0, 0, 1, 1, 1),
  ('9a11ce00-0000-4000-8000-000000000021', '9a11ce00-0000-4000-8000-000000000010', 'Kitchen', 'kitchen', 'ground', 1, 0, 1, 1, 2),
  ('9a11ce00-0000-4000-8000-000000000022', '9a11ce00-0000-4000-8000-000000000010', 'Study', 'work room', 'ground', 2, 0, 1, 1, 3),
  ('9a11ce00-0000-4000-8000-000000000023', '9a11ce00-0000-4000-8000-000000000010', 'Bedroom', 'sleeping room', 'upper', 0, 1, 2, 1, 4),
  ('9a11ce00-0000-4000-8000-000000000024', '9a11ce00-0000-4000-8000-000000000010', 'Garden Court', 'courtyard', 'outdoor', 2, 1, 1, 1, 5)
on conflict (id) do nothing;

insert into public.meyparadise_devices (id, home_id, room_id, name, kind, unit, state, state_note) values
  ('9a11ce00-0000-4000-8000-000000000030', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000020', 'Hall Thermostat', 'sensor', '°C', 'reading 18.5 °C', 'Owner-logged this morning.'),
  ('9a11ce00-0000-4000-8000-000000000031', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000021', 'Kitchen Humidity', 'sensor', '%RH', 'reading 58 %RH', 'Owner-logged after cooking.'),
  ('9a11ce00-0000-4000-8000-000000000032', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000020', 'Front Door Lock', 'lock', '', 'locked', 'Owner recording — no live lock, this is the logged state.'),
  ('9a11ce00-0000-4000-8000-000000000033', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000020', 'Hall Light', 'light', '', 'off', 'Owner-set state.'),
  ('9a11ce00-0000-4000-8000-000000000034', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000021', 'Main Meter', 'power', 'kWh', 'read daily', 'Meter reads are entered by hand on the Energy seat.'),
  ('9a11ce00-0000-4000-8000-000000000035', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000020', 'Alarm Panel', 'security', '', 'armed', 'Owner recording — the panel state as logged.'),
  ('9a11ce00-0000-4000-8000-000000000036', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000022', 'Study Air', 'sensor', '°C', 'reading 21.0 °C', 'Owner-logged at the desk.'),
  ('9a11ce00-0000-4000-8000-000000000037', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000024', 'Garden Soil', 'sensor', '%', 'reading 44 %', 'Owner-logged with a hand probe.')
on conflict (id) do nothing;

-- Recent user-logged readings (all above the seeded routine thresholds,
-- so nothing has fired yet — log a cold reading to prove the engine).
insert into public.meyparadise_readings (id, home_id, device_id, value, note, recorded_by, recorded_at) values
  ('9a11ce00-0000-4000-8000-000000000040', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000030', 18.5, 'Morning read, hall still cool.', '9a11ce00-0000-4000-8000-000000000001', now() - interval '2 hours'),
  ('9a11ce00-0000-4000-8000-000000000041', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000030', 19.2, 'Midday read.', '9a11ce00-0000-4000-8000-000000000002', now() - interval '26 hours'),
  ('9a11ce00-0000-4000-8000-000000000042', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000031', 58, 'After cooking.', '9a11ce00-0000-4000-8000-000000000001', now() - interval '3 hours'),
  ('9a11ce00-0000-4000-8000-000000000043', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000036', 21.0, 'Desk read.', '9a11ce00-0000-4000-8000-000000000002', now() - interval '5 hours'),
  ('9a11ce00-0000-4000-8000-000000000044', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000037', 44, 'Hand probe, garden beds.', '9a11ce00-0000-4000-8000-000000000001', now() - interval '30 hours')
on conflict (id) do nothing;
