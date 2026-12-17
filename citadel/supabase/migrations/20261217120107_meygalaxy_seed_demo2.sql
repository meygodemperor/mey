-- MeyGalaxy demo seed part 2: mission + phases + research log.
-- FK order: missions -> phases -> research. Split from 20261217120106 at
-- authoring time (8 KB apply-unit law); apply whole, in order.

-- mission: Seedling-1 rev2 -> Psyche (world id from seed 05), six phases
insert into public.meygalaxy_missions (id, owner_id, name, design_id, world_id, status, notes) values
  ('9a7a3001-7101-4000-8000-000000000001', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1',
   'Psyche Metal Survey — Seedling-1', '9a7a2002-7101-4000-8000-000000000002',
   '9a7a0005-7101-4000-8000-000000000005', 'planning',
   'Metal-rich main-belt target per JPL SBDB density 4.172 g/cm3. Simulation only — no flight hardware exists.')
on conflict (id) do nothing;

insert into public.meygalaxy_mission_phases (id, owner_id, mission_id, seq, phase, label, duration_ticks, notes) values
  ('9a7a4001-7101-4000-8000-000000000001', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a3001-7101-4000-8000-000000000001', 1, 'transit', 'Cruise to Psyche', 40, 'Main-engine burns; survey head babysits.'),
  ('9a7a4002-7101-4000-8000-000000000002', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a3001-7101-4000-8000-000000000001', 2, 'anchor', 'Anchor + prospect', 3, 'Lidar survey picks the anchor plain.'),
  ('9a7a4003-7101-4000-8000-000000000003', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a3001-7101-4000-8000-000000000001', 3, 'mine', 'Mine feedstock', 18, 'Regolith extraction at the anchor site.'),
  ('9a7a4004-7101-4000-8000-000000000004', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a3001-7101-4000-8000-000000000001', 4, 'refine', 'Refine feedstock', 12, 'Refinery cell separates metal fraction.'),
  ('9a7a4005-7101-4000-8000-000000000005', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a3001-7101-4000-8000-000000000001', 5, 'replicate', 'Replicate probe', 30, 'Fabricator bays print the daughter probe.'),
  ('9a7a4006-7101-4000-8000-000000000006', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a3001-7101-4000-8000-000000000001', 6, 'seed', 'Seed next world', 9, 'Daughter launches for the next target.')
on conflict (id) do nothing;

-- research log
insert into public.meygalaxy_research (id, author_id, title, body, tag) values
  ('9a7a5001-7101-4000-8000-000000000001', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1',
   'Catalogue source audit: JPL SBDB snapshot, le-systeme-solaire key-gated',
   'Probed api.le-systeme-solaire.net on 2026-12-17: HTTP 401, API key required. Shipped the NASA JPL Small-Body Database keyless snapshot instead (9 bodies, fetched 2026-12-17, source + date labelled on every dossier row). Hygiea density is NULL in SBDB and stays NULL.',
   'world'),
  ('9a7a5002-7101-4000-8000-000000000002', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1',
   'Seedling-1 rev2 budget derivation',
   'Mass/power/compute budgets are derived from the parts list, never typed: sum(part mass x qty), power draw vs generated, compute sum. Rev2 adds a second fabricator bay; check the power margin in the studio before trusting the replication phase.',
   'design'),
  ('9a7a5003-7101-4000-8000-000000000003', 'a9a2a9a2-a9a2-49a2-89a2-a9a2a9a2a9a2',
   'Reviewer note: replication throughput',
   'The replication phase assumes both fabricator bays run continuously. Confirm the simulation tick derives build progress from fabricator count + power margin, not from a fixed constant, before we call the mission ready.',
   'simulation')
on conflict (id) do nothing;
