-- MeyAgency founding seed: Ember Season + the agency roster. Mara Voss
-- and Juno Park are the founders (world builders); Kit Ade is the hero
-- demo seat. user_id links land via scripts/seed-auth.mjs (fixed auth
-- UUIDs, profile ids here are the deterministic app-side ids).

insert into public.meyagency_seasons (id, name, starts_at, active) values
  ('aa6a9001-9001-4901-8901-000000000901', 'Ember Season', now() - interval '2 days', true)
on conflict (id) do nothing;

insert into public.meyagency_profiles (id, slug, handle, display_name, city, kind, bio) values
  ('aa6a0001-0001-4001-8001-000000000001', 'mara-v', '@mara_builds_worlds', 'Mara Voss', 'Cape Town', 'founder',
    'Agency founder. Builds quest worlds the way other people build games — rules, places, stakes.'),
  ('aa6a0002-0002-4002-8002-000000000002', 'juno-p', '@juno_forges', 'Juno Park', 'Cape Town', 'founder',
    'Co-founder, Foundry District warden. If a quest can be made, Juno has already made it.'),
  ('aa6a0003-0003-4003-8003-000000000003', 'kit-a', '@kit_runs_quests', 'Kit Ade', 'Sea Point', 'hero',
    'Founding hero. First signature on the Harborlight roster; runs lanterns, tides and signal fires.'),
  ('aa6a0010-0010-4010-8010-000000000010', 'pell-r', '@pell_bets', 'Pell R.', 'Woodstock', 'hero',
    'Market regular. Reads odds the way sailors read weather.'),
  ('aa6a0011-0011-4011-8011-000000000011', 'soma-t', '@soma_forge', 'Soma T.', 'Woodstock', 'hero',
    'Forge crew captain. First billet out of the re-lit hearth has her name on it.'),
  ('aa6a0012-0012-4012-8012-000000000012', 'ines-w', '@ines_paints', 'Inès W.', 'Sea Point', 'hero',
    'Muralist. Painted the depot door through one whole marathon.'),
  ('aa6a0013-0013-4013-8013-000000000013', 'bram-d', '@bram_climbs', 'Bram D.', 'Hout Bay', 'hero',
    'Mountain legs. Kloof Nek before breakfast, twice.'),
  ('aa6a0014-0014-4014-8014-000000000014', 'zaid-k', '@zaid_signals', 'Zaid K.', 'Muizenberg', 'hero',
    'Signals and surf. If it needs a fire lit down the coast, Zaid is there.'),
  ('aa6a0015-0015-4015-8015-000000000015', 'rota-m', '@rota_watches', 'Rota M.', 'Bo-Kaap', 'hero',
    'Professional doubter — the market''s favourite failed-side bettor.')
on conflict (slug) do nothing;
