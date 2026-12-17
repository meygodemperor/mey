-- meyparadise seed part 2: routines, a routine-created task, meter
-- entries (last 7 days, relative so they never go stale), manual
-- ledger costs, and the security log. FK order: homes/devices/profiles
-- already seeded in part 1, then routines -> tasks/events.
insert into public.meyparadise_routines (id, home_id, name, description, trigger_device_id, metric, operator, threshold, action_text, enabled, created_by) values
  ('9a11ce00-0000-4000-8000-000000000060', '9a11ce00-0000-4000-8000-000000000010',
   'Cold snap', 'When a user-logged Hall Thermostat reading falls below 16 °C, create the stove task.',
   '9a11ce00-0000-4000-8000-000000000030', '°C', '<', 16,
   'Light the stove in the Hall and close the shutters', true, '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000061', '9a11ce00-0000-4000-8000-000000000010',
   'Damp kitchen', 'When a user-logged Kitchen Humidity reading rises above 70 %RH, open the windows.',
   '9a11ce00-0000-4000-8000-000000000031', '%RH', '>', 70,
   'Open the kitchen windows and switch on the extractor', true, '9a11ce00-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.meyparadise_tasks (id, home_id, routine_id, title, detail, status) values
  ('9a11ce00-0000-4000-8000-000000000065', '9a11ce00-0000-4000-8000-000000000010', null,
   'Restock the gatehouse batteries', 'Two AA cells for the alarm panel.', 'open')
on conflict (id) do nothing;

-- Manual meter reads: kwh per day, tariff snapshot 300c (the home rate).
insert into public.meyparadise_meter_entries (id, home_id, device_id, day, kwh, tariff_cents_per_kwh, note, recorded_by) values
  ('9a11ce00-0000-4000-8000-000000000070', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date - 6, 11.4, 300, 'Week started; cold evening.', '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000071', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date - 5, 9.8, 300, '', '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000072', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date - 4, 12.1, 300, 'Laundry day.', '9a11ce00-0000-4000-8000-000000000002'),
  ('9a11ce00-0000-4000-8000-000000000073', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date - 3, 10.2, 300, '', '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000074', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date - 2, 8.6, 300, 'Bright day, little heating.', '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000075', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date - 1, 10.9, 300, '', '9a11ce00-0000-4000-8000-000000000002'),
  ('9a11ce00-0000-4000-8000-000000000076', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000034', current_date, 7.3, 300, 'Today so far (morning read).', '9a11ce00-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.meyparadise_ledger_entries (id, home_id, label, amount_cents, kind, day, note, created_by) values
  ('9a11ce00-0000-4000-8000-000000000080', '9a11ce00-0000-4000-8000-000000000010', 'Firewood bundle', 18500, 'supplies', current_date - 2, 'For the Hall stove.', '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000081', '9a11ce00-0000-4000-8000-000000000010', 'Fibre subscription', 79900, 'subscription', current_date - 1, 'Monthly line.', '9a11ce00-0000-4000-8000-000000000001'),
  ('9a11ce00-0000-4000-8000-000000000082', '9a11ce00-0000-4000-8000-000000000010', 'Gate motor service', 125000, 'maintenance', current_date - 4, 'Annual service.', '9a11ce00-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.meyparadise_security_events (id, home_id, device_id, kind, state, note, recorded_by, recorded_at) values
  ('9a11ce00-0000-4000-8000-000000000090', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000035', 'arm', 'armed', 'Armed for the night. Recorded by the owner.', '9a11ce00-0000-4000-8000-000000000001', now() - interval '20 hours'),
  ('9a11ce00-0000-4000-8000-000000000091', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000032', 'lock', 'locked', 'Front door locked after the evening round.', '9a11ce00-0000-4000-8000-000000000002', now() - interval '19 hours'),
  ('9a11ce00-0000-4000-8000-000000000092', '9a11ce00-0000-4000-8000-000000000010', '9a11ce00-0000-4000-8000-000000000035', 'check', 'checked', 'Evening perimeter check, all quiet.', '9a11ce00-0000-4000-8000-000000000001', now() - interval '3 hours')
on conflict (id) do nothing;
