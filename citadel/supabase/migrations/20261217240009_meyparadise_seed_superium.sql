-- meyparadise seed part 3: the Superium directory (seeded demo
-- citadels as rows), one pending link request from the demo home,
-- and shared announcements. FK order: citadels -> links/announcements;
-- homes (part 1) -> links/announcements.
insert into public.meyparadise_citadels (id, name, city, country, keeper_name, blurb, status) values
  ('9a11ce00-0000-4000-8000-000000000100', 'Harbour Citadel', 'Durban', 'South Africa', 'Keeper Naledi',
   'A coastal citadel running on solar and rainwater. Links with inland homes for storm-season check-ins.', 'listed'),
  ('9a11ce00-0000-4000-8000-000000000101', 'Karoo Solar Citadel', 'Prince Albert', 'South Africa', 'Keeper Pieter',
   'Off-grid Karoo home: solar array, borehole, and a workshop that fabricates its own spares.', 'linked'),
  ('9a11ce00-0000-4000-8000-000000000102', 'Highveld Citadel', 'Johannesburg', 'South Africa', 'Keeper Ayanda',
   'A walled Highveld home with a neighbour watch rota shared across the street.', 'listed')
on conflict (id) do nothing;

insert into public.meyparadise_link_requests (id, from_home_id, to_citadel_id, message, status) values
  ('9a11ce00-0000-4000-8000-000000000120', '9a11ce00-0000-4000-8000-000000000010',
   '9a11ce00-0000-4000-8000-000000000100',
   'Paradise Citadel requests a link: storm-season check-ins and shared announcements.', 'pending')
on conflict (id) do nothing;

insert into public.meyparadise_announcements (id, citadel_id, home_id, title, body, created_at) values
  ('9a11ce00-0000-4000-8000-000000000110', '9a11ce00-0000-4000-8000-000000000101', null,
   'Karoo array expansion complete',
   'The Karoo Solar Citadel has finished its array expansion. Surplus capacity is offered to linked homes during the winter peak protocol.',
   now() - interval '2 days'),
  ('9a11ce00-0000-4000-8000-000000000111', '9a11ce00-0000-4000-8000-000000000100', null,
   'Storm season: harbour check-in rota opens',
   'Harbour Citadel opens its storm-season check-in rota. Linked homes report in twice daily when the coast warning is amber or higher.',
   now() - interval '6 hours'),
  ('9a11ce00-0000-4000-8000-000000000112', null, '9a11ce00-0000-4000-8000-000000000010',
   'Paradise Citadel joins the Superium directory',
   'The seeded demo home is online in MeyCitadelOS. All readings on this home are entered by hand and labelled user-logged.',
   now() - interval '1 day')
on conflict (id) do nothing;
