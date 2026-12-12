-- meymultiverse seed b: four starter heroes and legal power purchases.
-- Grants mint through the same rows user data uses; every hero is within
-- the 100-point workspace pool, so the first checker scan is clean.
-- Applied via Supabase MCP apply_migration named after this file.

insert into public.meymultiverse_entries (id, workspace_id, kind, title, body, status) values
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'character',
   'Mara Venn', 'Ferryman of the Harbour Steps. She has taken the League ferry across in every tide since she was fourteen, and she knows which step of the harbour ladder gives under a wet boot. First across the flood channel in the First Crossing.', 'active'),
  ('e0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'character',
   'Ilya Thorn', 'Ward-smith of the Lantern Concord. Signs every ward he lays, usually on the lintel where nobody thinks to look. Raised the Undermere bell-frame when the old one went quiet.', 'active'),
  ('e0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'character',
   'Sana Okafor', 'Night courier of the Lantern Market. Her routes are timed by the market lamps, and her messages arrive before the sender has finished sealing them. Carried the Charter to the League hall the same night it was signed.', 'active'),
  ('e0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'character',
   'Bram Kell', 'Keeper of the Drowner''s Chapel bell. A big man, a quiet chapel, and a rope worn smooth by forty years of hands. He rings the bell the Undermere answers to.', 'active')
on conflict (id) do nothing;

insert into public.meymultiverse_characters (id, workspace_id, entry_id, alias, status_flag, notes, finished) values
  ('c1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 'The Harbour Ferryman', 'active',
   'Wet boots, dry counsel. Knows every tide table by heart.', true),
  ('c1000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000002', 'The Lintel Smith', 'active',
   'Signs his wards where nobody thinks to look.', true),
  ('c1000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000003', 'The Night Courier', 'active',
   'Timed by the market lamps; never late by choice.', true),
  ('c1000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000004', 'The Bell Keeper', 'active',
   'Forty years on the chapel rope. Still the first to answer.', false)
on conflict (id) do nothing;

-- Legal grants (pool 100): Mara 12+18=30, Ilya 15+5=20,
-- Sana 30+10=40, Bram 25+6=31.
insert into public.meymultiverse_grants (id, workspace_id, character_id, power_id, tier_index) values
  ('60000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 1),
  ('60000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 1),
  ('60000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003', 1),
  ('60000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', 0),
  ('60000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000002', 2),
  ('60000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004', 1),
  ('60000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000001', 2),
  ('60000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001',
   'c1000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000003', 0)
on conflict (character_id, power_id) do nothing;
