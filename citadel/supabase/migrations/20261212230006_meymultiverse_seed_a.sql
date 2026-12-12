-- meymultiverse seed a: the demo seat's starter workspace, power menu,
-- and calendar. Renameable/deletable starter chart (is_starter = true);
-- the demo keeper (66666666-...) owns it. Applied via MCP named after file.

insert into public.meymultiverse_workspaces (id, name, points_pool, is_starter, created_by)
values ('a0000000-0000-4000-8000-000000000001', 'Starter Chart', 100, true,
  '66666666-6666-4666-8666-666666666666')
on conflict (id) do nothing;

insert into public.meymultiverse_memberships (id, workspace_id, user_id, email, role, accepted)
values ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
  '66666666-6666-4666-8666-666666666666', 'keeper@meymultiverse.demo', 'owner', true)
on conflict (workspace_id, email) do nothing;

insert into public.meymultiverse_calendar (id, workspace_id, config)
values ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
  '{"eras":[{"name":"First Tide","months":[{"name":"Sowing","days":30},{"name":"Longlight","days":30},{"name":"Harvest","days":30}]},{"name":"Second Tide","months":[{"name":"Thaw","days":28},{"name":"Lantern","days":31},{"name":"Falling","days":30}]}],"today":{"era":1,"month":1,"day":12}}'::jsonb)
on conflict (workspace_id) do nothing;

insert into public.meymultiverse_powers (id, workspace_id, name, description, provenance, tiers) values
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Tide Lifting',
   'Lifting and moving water — harbour work first, spectacle second.',
   'Raised on the Saltmarsh ferryman ropes; taught in the League boathouse.',
   '[{"label":"Spark","cost":5},{"label":"Lift","cost":12},{"label":"Surge","cost":25}]'::jsonb),
  ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Ember Step',
   'Short steps through lit doorways and unlit ones alike.',
   'Courier craft of the Lantern Market runners.',
   '[{"label":"Blink","cost":8},{"label":"Step","cost":18},{"label":"Vanish","cost":30}]'::jsonb),
  ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Aegis Ward',
   'Wards that hold a doorway, a boat, or a bad hour together.',
   'Concord smith-work; every ward signed by its maker.',
   '[{"label":"Patch","cost":6},{"label":"Wall","cost":15},{"label":"Citadel","cost":28}]'::jsonb),
  ('d0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'Far Voice',
   'A voice carried farther than the throat should allow.',
   'Learned over harbour fog, tested in the market crowd.',
   '[{"label":"Murmur","cost":4},{"label":"Call","cost":10},{"label":"Chorus","cost":22}]'::jsonb)
on conflict (id) do nothing;
