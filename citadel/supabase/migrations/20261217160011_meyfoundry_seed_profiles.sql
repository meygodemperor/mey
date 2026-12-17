-- MeyFoundry seed part 1: factory people. The forgemaster runs the
-- status machine + receives stock; the demo hero commissions orders
-- and builds loadouts (both sign in — scripts/seed-auth.mjs links
-- their auth users by slug after this seed). Two more heroes give the
-- loadout planner and order book depth. user_id stays null here (the
-- auth users are created by the seed script, never by SQL).

insert into public.meyfoundry_profiles (id, slug, display_name, role, bio) values
  ('f00df00d-0000-4000-8000-0000000000a1', 'mina-hart', 'Mina Hart', 'forgemaster',
   'Foundry master of the first fabrication factory. Signs every status flip; receives every lot.'),
  ('f00df00d-0000-4000-8000-0000000000a2', 'juno-vale', 'Juno Vale', 'hero',
   'Patrol hero. Demo seat: commissions gear and runs the loadout planner.'),
  ('f00df00d-0000-4000-8000-0000000000a3', 'tomas-reed', 'Tomas Reed', 'hero',
   'Heavy-lift rescue. Waits on the servo exoframe.'),
  ('f00df00d-0000-4000-8000-0000000000a4', 'aya-noor', 'Aya Noor', 'hero',
   'Courier pilot. Testing the personal lift jetpack when the cell stock allows.')
on conflict (slug) do nothing;
