-- MeyGalaxy demo seed (run scripts/seed-auth.mjs FIRST so auth.users exist).
-- Researcher seat: parts catalogue, Seedling-1 designs rev1/rev2, a Psyche
-- mission with six build-out phases, research-log entries. Reviewer seat:
-- profile + one review note. FK order: profiles -> parts -> designs ->
-- design_parts -> missions -> phases -> research.

-- profiles (auth users created by seed-auth.mjs; ids allocated for MeyGalaxy)
-- Mission/phases/research seed continues in 20261217120107 (8KB apply-unit law).
insert into public.meygalaxy_profiles (id, role, display_name) values
  ('a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'researcher', 'Probe Research Lead'),
  ('a9a2a9a2-a9a2-49a2-89a2-a9a2a9a2a9a2', 'reviewer', 'Independent Reviewer')
on conflict (id) do nothing;

-- parts catalogue (researcher-built)
insert into public.meygalaxy_parts (id, owner_id, name, kind, mass_kg, power_w, compute_gflops, cost_units, notes) values
  ('9a7a1001-7101-4000-8000-000000000001', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Truss Spine MK1', 'structure', 4200, 0, 0, 90, 'Primary load path; standard 66 cm bay spacing.'),
  ('9a7a1002-7101-4000-8000-000000000002', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Chemical Transfer Stage', 'propulsion', 6800, 120, 0, 140, 'Restartable mains for transit burns.'),
  ('9a7a1003-7101-4000-8000-000000000003', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Fission Surface Power 40', 'power', 9100, 40000, 0, 260, '40 kW class surface fission unit; waste heat feeds the refinery loop.'),
  ('9a7a1004-7101-4000-8000-000000000004', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Rad-Hard Compute Stack', 'compute', 340, 900, 850, 180, 'Autonomy + replication planning; triple-redundant voting.'),
  ('9a7a1005-7101-4000-8000-000000000005', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Regolith Refinery Cell', 'refinery', 5300, 6500, 40, 220, 'Separates metal feedstock from mined regolith.'),
  ('9a7a1006-7101-4000-8000-000000000006', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Autonomous Fabricator Bay', 'fabricator', 6100, 4800, 120, 240, 'Prints structure + refinery cells from refined feedstock.'),
  ('9a7a1007-7101-4000-8000-000000000007', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Deep-Space Comms Array', 'comms', 480, 1100, 10, 70, 'X/Ka band; store-and-forward survey products.'),
  ('9a7a1008-7101-4000-8000-000000000008', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Lidar Survey Head', 'sensor', 210, 300, 25, 60, 'Anchoring + prospecting survey.')
on conflict (id) do nothing;

-- designs: Seedling-1 rev1, then rev2 (researcher)
insert into public.meygalaxy_designs (id, owner_id, name, revision, parent_id, status, summary) values
  ('9a7a2001-7101-4000-8000-000000000001', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Seedling-1', 1, null, 'draft', 'First self-replicating probe sketch: mine, refine, replicate, seed.'),
  ('9a7a2002-7101-4000-8000-000000000002', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', 'Seedling-1', 2, '9a7a2001-7101-4000-8000-000000000001', 'review', 'Rev2: second fabricator bay for replication throughput; power budget re-derived.')
on conflict (id) do nothing;

insert into public.meygalaxy_design_parts (id, owner_id, design_id, part_id, qty) values
  ('9a7a2101-7101-4000-8000-000000000001', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2001-7101-4000-8000-000000000001', '9a7a1001-7101-4000-8000-000000000001', 1),
  ('9a7a2102-7101-4000-8000-000000000002', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2001-7101-4000-8000-000000000001', '9a7a1003-7101-4000-8000-000000000003', 1),
  ('9a7a2103-7101-4000-8000-000000000003', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2001-7101-4000-8000-000000000001', '9a7a1004-7101-4000-8000-000000000004', 1),
  ('9a7a2104-7101-4000-8000-000000000004', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2001-7101-4000-8000-000000000001', '9a7a1005-7101-4000-8000-000000000005', 1),
  ('9a7a2105-7101-4000-8000-000000000005', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2001-7101-4000-8000-000000000001', '9a7a1006-7101-4000-8000-000000000006', 1),
  ('9a7a2106-7101-4000-8000-000000000006', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1001-7101-4000-8000-000000000001', 1),
  ('9a7a2107-7101-4000-8000-000000000007', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1003-7101-4000-8000-000000000003', 1),
  ('9a7a2108-7101-4000-8000-000000000008', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1004-7101-4000-8000-000000000004', 1),
  ('9a7a2109-7101-4000-8000-000000000009', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1005-7101-4000-8000-000000000005', 1),
  ('9a7a2110-7101-4000-8000-000000000010', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1006-7101-4000-8000-000000000006', 2),
  ('9a7a2111-7101-4000-8000-000000000011', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1002-7101-4000-8000-000000000002', 1),
  ('9a7a2112-7101-4000-8000-000000000012', 'a9a1a9a1-a9a1-49a1-89a1-a9a1a9a1a9a1', '9a7a2002-7101-4000-8000-000000000002', '9a7a1008-7101-4000-8000-000000000008', 1)
on conflict (id) do nothing;

