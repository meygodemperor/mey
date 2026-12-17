-- meycitadel seeds part 1: the first sanctuary (Cape Town), its rooms,
-- and three programme tracks with daily practice schedules.
-- FK order: sanctuary -> rooms/programmes -> programme_items.
insert into public.meycitadel_sanctuaries (id, name, city, blurb, check_in_time, check_out_time)
values (
  'c17a0000-c17a-4000-8000-000000000001',
  'MeyCitadel Cape Town',
  'Cape Town',
  'The first sanctuary: a stone house under Table Mountain with no signal in the rooms, a quiet garden, and superhero spiritual training as the daily work. Cannabis is in the house for adult guests.',
  '14:00', '11:00'
) on conflict (id) do nothing;

insert into public.meycitadel_rooms (id, sanctuary_id, name, kind, sleeps, nightly_rate_cents, features, sort)
values
  ('c17a0000-c17a-4000-8000-000000000002', 'c17a0000-c17a-4000-8000-000000000001',
   'The Cloister Cell', 'single cell', 1, 145000, 'Stone vault, writing desk, garden door. No signal.', 1),
  ('c17a0000-c17a-4000-8000-000000000003', 'c17a0000-c17a-4000-8000-000000000001',
   'Courtyard Room', 'double', 2, 210000, 'Faces the inner courtyard; bath, two chairs, morning light.', 2),
  ('c17a0000-c17a-4000-8000-000000000004', 'c17a0000-c17a-4000-8000-000000000001',
   'Mountain Room', 'double', 2, 260000, 'Table Mountain through the window frame. Bath and reading nook.', 3),
  ('c17a0000-c17a-4000-8000-000000000005', 'c17a0000-c17a-4000-8000-000000000001',
   'The Long Room', 'family', 4, 340000, 'Long table, four beds, kitchenette. For training parties.', 4),
  ('c17a0000-c17a-4000-8000-000000000006', 'c17a0000-c17a-4000-8000-000000000001',
   'Keeper Loft', 'loft', 2, 180000, 'Above the garden gate. Where the night keeper sleeps.', 5)
on conflict (id) do nothing;

insert into public.meycitadel_programmes (id, sanctuary_id, track, title, description, days, level)
values
  ('c17a0000-c17a-4000-8000-000000000010', 'c17a0000-c17a-4000-8000-000000000001',
   'Stillpoint', 'Stillpoint — seven days of superhero spiritual training',
   'The founding programme. Dawn sits, silence hours, mountain walks and superhero spiritual training, every day, in that order.', 7, 'Foundations'),
  ('c17a0000-c17a-4000-8000-000000000011', 'c17a0000-c17a-4000-8000-000000000001',
   'Returning Hero', 'Returning Hero — a three-day intensive',
   'For heroes coming off the road: shorter, harder, quieter. Three days to loosen the old self and answer cleanly.', 3, 'Intensive'),
  ('c17a0000-c17a-4000-8000-000000000012', 'c17a0000-c17a-4000-8000-000000000001',
   'House Silence', 'House Silence — a weekend of kept silence',
   'Two days where the house speaks softly or not at all. Sits and walks only; meals in silence.', 2, 'All guests')
on conflict (id) do nothing;

-- Stillpoint daily template, seven days (day_offset 0..6).
insert into public.meycitadel_programme_items
  (programme_id, kind, title, day_offset, starts_minutes, minutes, sort)
select p.id, v.kind, v.title, d.day_offset, v.starts_minutes, v.minutes, v.sort
from public.meycitadel_programmes p
cross join generate_series(0, p.days - 1) as d(day_offset)
cross join (values
  ('sit',      'Dawn sit',                  390, 45,  1),
  ('silence',  'Silence hour',              480, 60,  2),
  ('walk',     'Mountain walk',             600, 90,  3),
  ('training', 'Superhero spiritual training', 840, 75, 4),
  ('call',     'Evening call — announcements and check-ins', 1050, 30, 5),
  ('sit',      'Night sit',                 1200, 30,  6)
) as v(kind, title, starts_minutes, minutes, sort)
where p.track = 'Stillpoint'
on conflict do nothing;

-- Returning Hero + House Silence share a shorter template.
insert into public.meycitadel_programme_items
  (programme_id, kind, title, day_offset, starts_minutes, minutes, sort)
select p.id, v.kind, v.title, d.day_offset, v.starts_minutes, v.minutes, v.sort
from public.meycitadel_programmes p
cross join generate_series(0, p.days - 1) as d(day_offset)
cross join (values
  ('sit',      'Dawn sit',         420, 40, 1),
  ('silence',  'Kept silence',     540, 90, 2),
  ('training', 'Training session', 780, 90, 3),
  ('walk',     'Garden walk',     1020, 45, 4),
  ('sit',      'Night sit',       1230, 30, 5)
) as v(kind, title, starts_minutes, minutes, sort)
where p.track in ('Returning Hero', 'House Silence')
on conflict do nothing;
