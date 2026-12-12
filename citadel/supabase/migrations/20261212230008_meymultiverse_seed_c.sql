-- meymultiverse seed c: planes, places, factions, artefact, dated
-- events, relationships, and a starter issue spine. Dates increase
-- along the depends_on chain, so the first checker scan is clean.
-- Applied via Supabase MCP apply_migration named after this file.

insert into public.meymultiverse_planes (id, workspace_id, name) values
  ('f1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'The Saltmarsh'),
  ('f1000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'The Undermere')
on conflict (id) do nothing;

insert into public.meymultiverse_entries (id, workspace_id, kind, title, body, status) values
  ('e0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'place',
   'Harbour Steps', 'Stone steps down to the ferry moorings. One tread gives under a wet boot; Mara has marked it with a chalk line nobody has erased in nine years.', 'mapped'),
  ('e0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'place',
   'Lantern Market', 'The night market under the harbour lanterns. Stall rows are re-drawn every Longlight, and the lamps set the courier timetable.', 'mapped'),
  ('e0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000001', 'place',
   'Drowner''s Chapel', 'A small chapel at the waterline whose bell the Undermere answers. Bram keeps the rope; the bell keeps the hours.', 'mapped'),
  ('e0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000001', 'faction',
   'Saltmarsh League', 'The harbour council of boat-owners, ferrymen and tide-watchers. Runs the ferry rota and the flood channel.', 'chartered'),
  ('e0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000001', 'faction',
   'Lantern Concord', 'The ward-smiths and lamp-keepers who sign their work on lintels. Custodians of the market lamps and the chapel frame.', 'chartered'),
  ('e0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000001', 'artefact',
   'The Brass Astrolabe', 'A League instrument for reading tide and star together. Raised above the harbour steps so a ferryman can check both at once.', 'kept at the Harbour Steps')
on conflict (id) do nothing;

insert into public.meymultiverse_places (id, workspace_id, entry_id, plane_id) values
  ('90000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000011', 'f1000000-0000-4000-8000-000000000001'),
  ('90000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000012', 'f1000000-0000-4000-8000-000000000001'),
  ('90000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000013', 'f1000000-0000-4000-8000-000000000002')
on conflict (entry_id) do nothing;

insert into public.meymultiverse_entries (id, workspace_id, kind, title, body, status) values
  ('20000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'event',
   'The First Crossing', 'Mara took the League ferry across the flood channel at the top of the tide — the first crossing under the new rota, logged at the Harbour Steps.', 'recorded'),
  ('20000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'event',
   'Lantern Market Charter', 'The Concord and the League signed the Charter that sets the market lamps, the courier hours, and who keeps the lantern oil.', 'recorded'),
  ('20000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'event',
   'The Undermere Bell', 'Ilya raised the new bell-frame at Drowner''s Chapel; Bram rang it once, and the Undermere answered on the third stroke.', 'recorded')
on conflict (id) do nothing;

insert into public.meymultiverse_events (id, workspace_id, entry_id, era_index, month_index, day, actor_entry_id, place_entry_id, depends_on_event_id) values
  ('30000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001', 0, 0, 3,
   'e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000011', null),
  ('30000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000002', 0, 1, 10,
   'e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000012',
   '30000000-0000-4000-8000-000000000001'),
  ('30000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000003', 1, 0, 2,
   'e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000013',
   '30000000-0000-4000-8000-000000000002')
on conflict (entry_id) do nothing;

insert into public.meymultiverse_relationships (id, workspace_id, from_entry_id, to_entry_id, label) values
  ('50000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000021', 'leads the harbour watch of'),
  ('50000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000022', 'forges wards for'),
  ('50000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000012', 'runs messages through'),
  ('50000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000013', 'keeps the bell of'),
  ('50000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000023', '20000000-0000-4000-8000-000000000003', 'was raised to mark')
on conflict (id) do nothing;

insert into public.meymultiverse_issues (id, workspace_id, title, spine)
values ('40000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
  'Starter Chart — Issue Nº 1',
  '["e0000000-0000-4000-8000-000000000001","e0000000-0000-4000-8000-000000000003","e0000000-0000-4000-8000-000000000002"]'::jsonb)
on conflict (id) do nothing;
