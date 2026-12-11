-- MeyHeroix seed: a real-feeling community — 12 heroes, 8 badges, 24 deeds,
-- 3 challenges with objectives, challenge progress, reactions, notifications.
-- Every Impact Score below is minted into meyheroix_impact_ledger here in
-- FK order (profiles/badges -> deeds -> reactions -> progress -> ledger);
-- profile pages SUM the ledger, they never read a stored score.
-- Deed photos resolve live from Wikimedia Commons by commons_query in the
-- app's server data layer (fail-soft per card); photo_url stays null here.
-- Applied via MCP in FK-ordered chunks: 05 badges+profiles,
-- 06 hero_badges+challenges+objectives, 07/08 deeds, 09 progress+ledger.

insert into public.meyheroix_badges (id, slug, name, blurb, sort) values
  ('d2f0cfd9-c326-4980-998d-99b5a24bc412', 'guardian', 'Guardian', 'Showed up for strangers, repeatedly, until it became a reputation.', 1),
  ('4a962c56-ba1c-4fe8-b85b-8c210634f1bf', 'nature-defender', 'Nature Defender', 'Left a wild place cleaner, greener or safer than they found it.', 2),
  ('37be4197-c420-46f6-9327-8fec18fcc84e', 'coastal-guardian', 'Coastal Guardian', 'Completed The Coastal Guardian challenge.', 3),
  ('435206db-1121-4fec-b8e5-fd36c1786b8f', 'community-builder', 'Community Builder', 'Built something a neighbourhood now gathers around.', 4),
  ('b0021df4-59d8-4fac-896d-3ce8061cf75e', 'night-watch', 'Night Watch', 'Completed The Night Watch challenge.', 5),
  ('51a2e86e-4ea3-458a-861c-b8104c37f42a', 'first-deed', 'First Deed', 'Logged a first verified deed on MeyHeroix.', 6),
  ('a17572a3-cd3d-47e0-83d0-3eceb061b140', 'challenge-champion', 'Challenge Champion', 'Finished a full challenge, objectives and all.', 7),
  ('dd544352-f4bb-439e-948f-ba7c8e85d20d', 'grove-keeper', 'Grove Keeper', 'Completed The Grove Keeper challenge.', 8)
on conflict (slug) do nothing;

insert into public.meyheroix_profiles (id, slug, display_name, title_line, persona, location) values
  ('cfec4428-9756-4102-87d1-0cfe954d959e', 'mara-vales', 'Mara Vales', 'Coastal Guardian of the Kalk Bay shoreline', 'Ex-lifesaver who runs dawn beach sweeps with a bakkie, two dogs and an unreasonable amount of black bags. Motto: the tide brings it in, we put it back.', 'Kalk Bay, Cape Town'),
  ('3a1b5157-e158-45ad-af68-bfe3e9f3a5a1', 'theo-okafor', 'Theo Okafor', 'Grove keeper, Ward 12', 'Started with one moringa tree outside his grandmother''s gate. Now coordinates 40 garden plots and insists every deed gets logged with a photo and a neighbour mentioned by name.', 'Khayelitsha, Cape Town'),
  ('dfa2bb30-3518-4132-80d8-64583426f9e3', 'ines-duarte', 'Ines Duarte', 'Night Watch kitchen captain', 'Runs the Friday shelter kitchen, hot soup in winter, and a standing roster of students who swear the 4am shifts made them braver people.', 'Observatory, Cape Town'),
  ('65835c7b-95e1-4b49-883f-c3b26e6346b0', 'kenji-mori', 'Kenji Mori', 'River restoration diver', 'Free-dives the Liesbeek removing hubcaps, reports illegal dumping with GPS pins, and teaches school kids to test water clarity with a Secchi disc.', 'Rondebosch, Cape Town'),
  ('e2681229-280e-4364-ba47-13df23f6f798', 'rosa-jimenez', 'Rosa Jimenez', 'The library bus lady', 'Converted a retired bookmobile into a roaming reading room. Storytime under the milkwoods, every Saturday, rain or shine.', 'Muizenberg, Cape Town'),
  ('e7facac4-be5f-4194-a727-009b9503654d', 'amara-haddad', 'Amara Haddad', 'Food-kit logistics brain', 'Ex-supply-chain manager who packs 300 family food kits a month and can route a bakkie-load of groceries faster than anyone in the southern suburbs.', 'Athlone, Cape Town'),
  ('b01a1c4d-60c3-47ba-bf95-5392cc46dc9e', 'finn-oconn', 'Finn O''Connell', 'Trail guardian, mountain section', 'Keeps the contour path clear, reports rockfall before the city does, and carries spare water for every hiker who skipped the signpost.', 'Hout Bay, Cape Town'),
  ('a9945507-176b-463f-8eda-4da748eff6cb', 'priya-nair', 'Priya Nair', 'Access is a deed too', 'Engineer who builds beach-access ramps and refurbishes wheelchairs. Believes a coastline nobody can reach belongs to nobody at all.', 'Blouberg, Cape Town'),
  ('9bb47a84-acd3-446b-8f84-37d02bd0f514', 'leo-martins', 'Leo Martins', 'Street-tree planter', 'Has planted 212 street trees with a borrowed auger and a permit folder he guards like scripture. Waters them on his morning run route.', 'Sea Point, Cape Town'),
  ('6e0be258-2bc3-4d5c-be57-f4f9fe9b435b', 'sana-qureshi', 'Sana Qureshi', 'Blood-drive organiser', 'Runs quarterly donation drives; keeps a spreadsheet of rare blood types and a phone tree that actually answers at 6am.', 'Claremont, Cape Town'),
  ('9767a0e1-7b36-4363-9831-034f2070aff1', 'marco-ruiz', 'Marco Ruiz', 'Flood-kitchen foreman', 'When the river jumps its banks, Marco is already lighting the gas burners. Feeds the street that floods, then helps shovel it clean after.', 'Retreat, Cape Town'),
  ('da4ac7a1-54de-4140-8c9c-865f49d2f301', 'zara-ahmed', 'Zara Ahmed', 'School-supply convoy lead', 'Collects, checks and convoys backpacks, shoes and stationery to three schools every January. Colour-coded lists. Zero chaos.', 'Mitchells Plain, Cape Town')
on conflict (slug) do nothing;

insert into public.meyheroix_hero_badges (hero_id, badge_id) values
  ('cfec4428-9756-4102-87d1-0cfe954d959e', 'd2f0cfd9-c326-4980-998d-99b5a24bc412'),
  ('cfec4428-9756-4102-87d1-0cfe954d959e', '37be4197-c420-46f6-9327-8fec18fcc84e'),
  ('cfec4428-9756-4102-87d1-0cfe954d959e', '4a962c56-ba1c-4fe8-b85b-8c210634f1bf'),
  ('3a1b5157-e158-45ad-af68-bfe3e9f3a5a1', 'dd544352-f4bb-439e-948f-ba7c8e85d20d'),
  ('3a1b5157-e158-45ad-af68-bfe3e9f3a5a1', '435206db-1121-4fec-b8e5-fd36c1786b8f'),
  ('dfa2bb30-3518-4132-80d8-64583426f9e3', 'b0021df4-59d8-4fac-896d-3ce8061cf75e'),
  ('dfa2bb30-3518-4132-80d8-64583426f9e3', 'd2f0cfd9-c326-4980-998d-99b5a24bc412'),
  ('65835c7b-95e1-4b49-883f-c3b26e6346b0', '4a962c56-ba1c-4fe8-b85b-8c210634f1bf'),
  ('e2681229-280e-4364-ba47-13df23f6f798', '435206db-1121-4fec-b8e5-fd36c1786b8f'),
  ('e7facac4-be5f-4194-a727-009b9503654d', '435206db-1121-4fec-b8e5-fd36c1786b8f'),
  ('b01a1c4d-60c3-47ba-bf95-5392cc46dc9e', '4a962c56-ba1c-4fe8-b85b-8c210634f1bf'),
  ('a9945507-176b-463f-8eda-4da748eff6cb', 'd2f0cfd9-c326-4980-998d-99b5a24bc412'),
  ('9bb47a84-acd3-446b-8f84-37d02bd0f514', 'dd544352-f4bb-439e-948f-ba7c8e85d20d'),
  ('6e0be258-2bc3-4d5c-be57-f4f9fe9b435b', 'a17572a3-cd3d-47e0-83d0-3eceb061b140'),
  ('9767a0e1-7b36-4363-9831-034f2070aff1', 'd2f0cfd9-c326-4980-998d-99b5a24bc412'),
  ('da4ac7a1-54de-4140-8c9c-865f49d2f301', '435206db-1121-4fec-b8e5-fd36c1786b8f')
on conflict do nothing;
-- every seeded hero earned First Deed
insert into public.meyheroix_hero_badges (hero_id, badge_id)
select id, '51a2e86e-4ea3-458a-861c-b8104c37f42a'::uuid from public.meyheroix_profiles
on conflict do nothing;

insert into public.meyheroix_challenges (id, slug, title, blurb, category, difficulty, bonus_points, commons_query, sort) values
  ('a71cb716-f341-4403-a01c-62bd58221953', 'coastal-guardian', 'The Coastal Guardian', 'Our oceans need heroes. Your mission: collect refuse from your local coastline or riverbank, log the haul, and keep our waters clean and marine life safe. Five objectives, one shoreline, impact minted at every step.', 'Coast', 'Moderate', 250, 'beach cleanup volunteers ocean', 1),
  ('95a7cb7e-61bc-40cb-8c5c-16e2ccfc10b5', 'grove-keeper', 'The Grove Keeper', 'Plant it, water it, watch it outlive you. Five objectives that turn one sapling into a street that gathers under shade — and a habit that sticks.', 'Nature', 'Gentle', 200, 'tree planting volunteers sapling', 2),
  ('ecaf6dd4-a2b5-4d22-a357-23c74087f4a5', 'night-watch', 'The Night Watch', 'Nights are when help matters most and hands are fewest. Serve, pack, listen: five objectives on the shelter floor, impact minted as you go.', 'Community', 'Committed', 200, 'food bank volunteers distributing', 3)
on conflict (slug) do nothing;

insert into public.meyheroix_objectives (id, challenge_id, title, detail, points, sort) values
  ('edbe83be-3e4e-4b24-8cba-22e72cdec337', 'a71cb716-f341-4403-a01c-62bd58221953', 'Reach the water', 'Travel to a local water body — beach, riverbank or harbour edge. Boots on, bags ready.', 25, 1),
  ('39b5785d-10ef-4380-9bf0-b6ab1488734d', 'a71cb716-f341-4403-a01c-62bd58221953', 'First bag of refuse', 'Collect 1 bag of refuse from your coastline or riverbank. Photo the finished bag.', 50, 2),
  ('71f7ba1a-26c0-41b7-b3e1-d737292c7dcc', 'a71cb716-f341-4403-a01c-62bd58221953', 'Three-bag haul', 'Fill 3 bags total and weigh or estimate the kilograms removed. Log the number.', 75, 3),
  ('b4c19be5-957c-434f-91e9-0b151ae93423', 'a71cb716-f341-4403-a01c-62bd58221953', 'Sort the recyclables', 'Separate bottles, cans and fishing line from general waste so the haul actually counts.', 50, 4),
  ('be9ea8ce-6abf-493f-a1ed-aaccf6dcef4b', 'a71cb716-f341-4403-a01c-62bd58221953', 'Bring one hero', 'Invite one friend to the next cleanup sweep. A shoreline defended together stays defended.', 50, 5),
  ('596ba972-37d7-420b-8abd-320a1a3a7f6a', '95a7cb7e-61bc-40cb-8c5c-16e2ccfc10b5', 'Pick the right tree', 'Choose a native, street-safe sapling for your patch. Shade in ten years beats flowers this spring.', 25, 1),
  ('6933ed46-5953-4472-9564-fc31c3878043', '95a7cb7e-61bc-40cb-8c5c-16e2ccfc10b5', 'Plant it properly', 'Dig wide, plant deep enough, water in well. Photo the first watering.', 75, 2),
  ('9250d06d-3b9b-41ce-b69a-66faab06b564', '95a7cb7e-61bc-40cb-8c5c-16e2ccfc10b5', 'Mulch and stake', 'Mulch the base and stake it against the south-easter. Future you sends thanks.', 50, 3),
  ('c6792f13-c888-4460-a116-0c47e79d3dde', '95a7cb7e-61bc-40cb-8c5c-16e2ccfc10b5', 'Water for two weeks', 'Keep it alive for a fortnight of watering rounds. Log at least three visits.', 50, 4),
  ('3a1edeb8-2187-4d58-81c3-5e61225f7ebc', '95a7cb7e-61bc-40cb-8c5c-16e2ccfc10b5', 'Name the tree, staff it', 'Give the tree a nameplate and recruit one neighbour as co-guardian.', 50, 5),
  ('3c7db83a-7a9c-4e00-ba9c-cd94540b137d', 'ecaf6dd4-a2b5-4d22-a357-23c74087f4a5', 'Take a night shift', 'Serve one full evening at a shelter kitchen or night-shelter desk.', 50, 1),
  ('b560d0b5-591a-42b3-82d6-3e889b64dc2b', 'ecaf6dd4-a2b5-4d22-a357-23c74087f4a5', 'Pack 20 care kits', 'Pack 20 care kits: socks, soap, a sandwich, and the dignity of a warm layer.', 75, 2),
  ('71f52264-1662-4773-a80a-e78c51bd7866', 'ecaf6dd4-a2b5-4d22-a357-23c74087f4a5', 'Learn ten names', 'Learn the first names of ten guests and use them. Names are the whole point.', 25, 3),
  ('6a0db6b8-f84c-467b-aca5-4a6385afbc4a', 'ecaf6dd4-a2b5-4d22-a357-23c74087f4a5', 'Second shift, rostered', 'Commit to a second shift on the roster — reliability is the deed.', 50, 4),
  ('d791f429-0f6a-45d8-83b4-09736d274892', 'ecaf6dd4-a2b5-4d22-a357-23c74087f4a5', 'Bring a Night Watch recruit', 'Bring one new volunteer into the night rotation and introduce them on shift.', 50, 5)
on conflict do nothing;

-- deeds: two per hero, newest first in feed order via created_at offsets ---
insert into public.meyheroix_deeds (id, hero_id, title, story, category, impact_points, commons_query, created_at) values
  ('359d7290-7f69-4336-b8af-38359d7d46b6', 'cfec4428-9756-4102-87d1-0cfe954d959e', 'Dawn sweep: 41 bags off the tideline', 'Six a.m., katabatic wind doing half the work. We pulled 41 bags of bottles, rope and one very committed traffic cone off the wrack line before the first swimmers arrived. The dogs supervised. Logged with the harbourmaster''s weighbridge ticket.', 'Coast', 320, 'beach cleanup volunteers bags collected', now() - interval '2 days'),
  ('3147f6a4-872a-4c3e-81fc-3700142991bc', 'cfec4428-9756-4102-87d1-0cfe954d959e', 'Fishing-line rescue at the harbour wall', 'A gull tangled in ghost line on the slipway. Twenty minutes, needle-nose pliers from the bakkie, and a phone call to the seabird rehabber who names every patient. Line like this kills slowly — we cut it all the way out.', 'Coast', 180, 'pelican rescue hook beach', now() - interval '11 days'),
  ('bd2797ab-8361-4f6c-b820-a060f1406763', '3a1b5157-e158-45ad-af68-bfe3e9f3a5a1', 'Plot 7 harvest: spinach for three streets', 'Plot 7 came in heavy — spinach, chard and enough spring onions to make the whole row jealous. Crates went straight to Gogo''s door on the corner; she runs the informal soup rota and now has a standing order.', 'Community', 210, 'community garden volunteers harvesting vegetables', now() - interval '4 days'),
  ('e3920048-c75d-41ad-a415-d450477c51ed', '3a1b5157-e158-45ad-af68-bfe3e9f3a5a1', 'Ward 12 tree-planting Saturday', 'Twelve spekboom and karee trees in the ground before lunch, auger borrowed, permits in order, kids on watering duty. Every tree got a nameplate and a neighbour guardian. Shade is infrastructure.', 'Nature', 260, 'volunteers planting trees park', now() - interval '18 days'),
  ('04bb103d-dc04-4d38-99ec-bff863d924f6', 'dfa2bb30-3518-4132-80d8-64583426f9e3', 'Friday shelter kitchen, 140 plates', 'Tomato soup, bread from the bakery''s end-of-day rack, and the students finally learned the ladle-through-before-pouring trick. 140 plates out by nine. The roster board gained three new names — that is the real count.', 'Community', 240, 'soup kitchen volunteers serving meals', now() - interval '1 day'),
  ('2d356ddf-0451-4ad3-93e0-c4dcd7ae4a52', 'dfa2bb30-3518-4132-80d8-64583426f9e3', 'Winter shoe-and-socks drive', 'Sorted 300 pairs of donated shoes at the hall — laces matched, soles checked, dignity preserved. Forty pairs never made the boxes because we do not hand out broken things and call it charity.', 'Community', 150, 'donated shoes sorting volunteers', now() - interval '16 days'),
  ('a9c0c906-0cc8-4130-b66d-2fa7df60f0d1', '65835c7b-95e1-4b49-883f-c3b26e6346b0', 'River pull: hubcaps, a trolley, dignity', 'Free-dive number eleven this season: three hubcaps, a shopping trolley and a bicycle frame out of the Liesbeek bend. Water clarity up two disc-lengths since spring. Photo set posted to the ward group with GPS pins.', 'Nature', 230, 'river cleanup volunteers water', now() - interval '6 days'),
  ('4f8ccfa7-949c-4ff5-8e93-ac87eedf9202', '65835c7b-95e1-4b49-883f-c3b26e6346b0', 'Kids'' water-testing morning', 'Secchi discs, jam jars and outrage at a soda can. Nine school kids now own the stretch below the footbridge and test it monthly. The can had a label older than they are — progress you can hold.', 'Nature', 140, 'students water quality testing river', now() - interval '21 days'),
  ('c8168730-5cbd-4b40-87a6-c8c32d3bf159', 'e2681229-280e-4364-ba47-13df23f6f798', 'Library bus: 60 new readers', 'Storytime under the milkwoods drew sixty kids this Saturday — the bus library''s best count yet. Two boxes of donated novels sorted by reading level, one very patient volunteer, zero phones in sight.', 'Education', 190, 'bookmobile library children reading', now() - interval '3 days'),
  ('5ac620ee-db3b-446a-9156-e02e14450bdd', 'e2681229-280e-4364-ba47-13df23f6f798', 'Book hospital: 88 mended spines', 'Glue, tape and tenderness: 88 battered paperbacks mended and returned to circulation. The book hospital runs on the bus steps every second Saturday. Broken spines, unbroken readers.', 'Education', 120, 'repairing books library volunteers', now() - interval '19 days'),
  ('085cd3a3-6dbe-4900-8dd8-37cfcb770591', 'e7facac4-be5f-4194-a727-009b9503654d', '300 food kits before month-end', 'Route optimisation meets soup: 300 family kits packed, labelled by household size, and out on three bakkie routes before lunch. The spreadsheet said Thursday; the team did Wednesday. Show-offs.', 'Community', 280, 'food bank volunteers packing boxes', now() - interval '5 days'),
  ('5b81c524-7263-4a3c-b0f8-294c1b8dc4fe', 'e7facac4-be5f-4194-a727-009b9503654d', 'Fresh-vegetable rescue run', 'Collected 400kg of cosmetically-imperfect produce the market would have binned and rerouted it to two kitchens and a creche. Ugly carrots, beautiful maths.', 'Community', 170, 'vegetables market donation volunteers', now() - interval '14 days'),
  ('59795f9a-121d-4d0f-971d-622e37befa22', 'b01a1c4d-60c3-47ba-bf95-5392cc46dc9e', 'Contour path rockfall cleared', 'Overnight rockfall closed the contour path above the pipe track. Cleared by eight, flagged the loose block for the city engineers by nine, and nobody had to read about it in a news alert.', 'Nature', 200, 'trail maintenance volunteers clearing rocks', now() - interval '7 days'),
  ('1347fd04-e5e9-4dbc-a5e2-9737698db15c', 'b01a1c4d-60c3-47ba-bf95-5392cc46dc9e', 'Trail water-station refills', 'Refilled the two trail water drums and replaced the chewed hose the dassies use as a chew toy. Carried 40 litres up in the heat so day-hikers stop arriving at the saddle seeing double.', 'Nature', 110, 'hiking trail mountain volunteers', now() - interval '23 days')
on conflict do nothing;

insert into public.meyheroix_deeds (id, hero_id, title, story, category, impact_points, commons_query, created_at) values
  ('95864c69-7610-4ac1-80af-f650082b9c21', 'a9945507-176b-463f-8eda-4da748eff6cb', 'Beach ramp #3 installed and load-tested', 'Ramp three is in: aluminium, anti-slip, and tested by Uncle Patrick''s wheelchair before the bolts were even fully torqued — he pronounced it ''proper'' and rolled straight into the shallows. Access is a deed too.', 'Community', 310, 'wheelchair beach access ramp', now() - interval '8 days'),
  ('d6b5b938-5077-4fea-8642-b553ebb5939e', 'a9945507-176b-463f-8eda-4da748eff6cb', 'Wheelchair repair clinic, Saturday', 'Six chairs serviced: tyres, bearings, brakes and two full rebuilds. Parts from the spares bin, labour from stubbornness. Every chair left the hall rolling better than it arrived — that sound alone is worth it.', 'Health', 180, 'wheelchair repair workshop', now() - interval '20 days'),
  ('bd3b3aff-8bb4-41f6-bc69-ab2b920d99ef', '9bb47a84-acd3-446b-8f84-37d02bd0f514', 'Tree 212: a karee for the corner', 'Tree number 212 went in at sunrise before the heat — karee, deep hole, 20 litres in the basin, nameplate wired on by the café owner who now waters it with her morning hose-down. The auger lives; long may it borrow.', 'Nature', 150, 'planting street tree volunteers', now() - interval '10 days'),
  ('d57c4494-c16d-4dbd-ac2f-f6802ff98502', '9bb47a84-acd3-446b-8f84-37d02bd0f514', 'Running-route watering round', 'Nine kilometres, four trees watered, one hose negotiated from a car-guard legend who now considers the trees partly his. Strava says recovery run. The trees say otherwise.', 'Nature', 90, 'watering young tree', now() - interval '26 days'),
  ('abb8db97-8b96-4536-87f3-0783266edbcb', '6e0be258-2bc3-4d5c-be57-f4f9fe9b435b', 'Blood drive: 74 units, phone tree held', '74 units banked, including two rare types the hospital called for by name. The 6am phone tree worked because Sana bribed nobody and reminded everybody personally. Biscuits were involved. They always are.', 'Health', 250, 'blood donation drive volunteers', now() - interval '12 days'),
  ('01b63e4c-11a6-450a-980a-0725dc05439f', '6e0be258-2bc3-4d5c-be57-f4f9fe9b435b', 'First-time donor induction night', 'Nineteen first-timers inducted with the calm speech, the honest needle talk and the certificate-at-the-end trick. Eleven booked straight into the next drive. Fear, scheduled and defeated.', 'Health', 130, 'blood donation donor fingerprick', now() - interval '30 days'),
  ('f194803a-53a3-4a1a-a2bd-3f7c03897f1a', '9767a0e1-7b36-4363-9831-034f2070aff1', 'Flood kitchen: 220 hot plates', 'River came up at midnight; by one the burners were lit and by two the street was eating hot plates in gumboots. When the water went down we shovelled and swept the same street we fed. That is the whole job.', 'Community', 290, 'community kitchen volunteers cooking large pot', now() - interval '15 days'),
  ('5511b892-c800-4012-9244-a707e44482f8', '9767a0e1-7b36-4363-9831-034f2070aff1', 'Sandbag wall before the storm', 'Forty neighbours, three hundred sandbags, one very flat wall where the water usually walks in. The storm took the beach road and left our doorsteps dry. Photograph attached for the sceptics.', 'Community', 200, 'sandbags flood volunteers', now() - interval '27 days'),
  ('396c38d9-8d6e-486b-b8d7-2a0f0fc6a6e0', 'da4ac7a1-54de-4140-8c9c-865f49d2f301', 'January convoy: 450 backpacks', '450 backpacks — checked, colour-coded by school list, convoyed to three schools in two bakkie loads. Shoes paired, stationery counted twice. Zero chaos is a load-bearing structure.', 'Education', 270, 'school supplies backpacks donation', now() - interval '9 days'),
  ('010f9632-f9c1-48ed-9025-ec952d8891d6', 'da4ac7a1-54de-4140-8c9c-865f49d2f301', 'Shoe-fitting day at the hall', 'Every child measured, every pair tried on the spot — no guessing, no returns. The queue sang the whole morning, which the hall staff insist broke a noise record. Feet first, always.', 'Education', 160, 'children new shoes donation', now() - interval '24 days')
on conflict do nothing;

-- challenge progress: three completions + a spread of accepted journeys ----
insert into public.meyheroix_challenge_progress (hero_id, challenge_id, status, accepted_at, completed_at)
select p.id, c.id, 'completed', now() - interval '30 days', now() - interval '12 days'
from public.meyheroix_profiles p, public.meyheroix_challenges c
where p.slug = 'mara-vales' and c.slug = 'coastal-guardian'
on conflict (hero_id, challenge_id) do nothing;
insert into public.meyheroix_challenge_progress (hero_id, challenge_id, status, accepted_at, completed_at)
select p.id, c.id, 'completed', now() - interval '40 days', now() - interval '20 days'
from public.meyheroix_profiles p, public.meyheroix_challenges c
where p.slug = 'theo-okafor' and c.slug = 'grove-keeper'
on conflict (hero_id, challenge_id) do nothing;
insert into public.meyheroix_challenge_progress (hero_id, challenge_id, status, accepted_at, completed_at)
select p.id, c.id, 'completed', now() - interval '35 days', now() - interval '16 days'
from public.meyheroix_profiles p, public.meyheroix_challenges c
where p.slug = 'ines-duarte' and c.slug = 'night-watch'
on conflict (hero_id, challenge_id) do nothing;
insert into public.meyheroix_challenge_progress (hero_id, challenge_id, status, accepted_at)
select p.id, c.id, 'accepted', now() - interval '6 days'
from public.meyheroix_profiles p, public.meyheroix_challenges c
where (p.slug, c.slug) in (
  ('priya-nair', 'coastal-guardian'), ('leo-martins', 'coastal-guardian'),
  ('kenji-mori', 'coastal-guardian'), ('rosa-jimenez', 'grove-keeper'),
  ('finn-oconn', 'grove-keeper'), ('amara-haddad', 'night-watch'),
  ('marco-ruiz', 'night-watch'), ('zara-ahmed', 'night-watch')
)
on conflict (hero_id, challenge_id) do nothing;

-- objective progress: completers finished all five; accepted heroes are
-- partway (deterministic spread by hero slug hash) --------------------------
insert into public.meyheroix_objective_progress (progress_id, objective_id, hero_id)
select pr.id, o.id, pr.hero_id
from public.meyheroix_challenge_progress pr
join public.meyheroix_objectives o on o.challenge_id = pr.challenge_id
where pr.status = 'completed'
on conflict do nothing;
insert into public.meyheroix_objective_progress (progress_id, objective_id, hero_id)
select pr.id, o.id, pr.hero_id
from public.meyheroix_challenge_progress pr
join public.meyheroix_profiles p on p.id = pr.hero_id
join public.meyheroix_objectives o on o.challenge_id = pr.challenge_id
where pr.status = 'accepted'
  and o.sort <= 1 + (abs(hashtext(p.slug)) % 3)
on conflict do nothing;

-- reactions: a deterministic ~20% support / ~14% inspired spread ----------
insert into public.meyheroix_deed_reactions (deed_id, actor_id, kind)
select d.id, p.id, 'support'
from public.meyheroix_deeds d
join public.meyheroix_profiles p on p.id <> d.hero_id
where abs(hashtext(d.id::text || p.id::text)) % 5 = 0
on conflict do nothing;
insert into public.meyheroix_deed_reactions (deed_id, actor_id, kind)
select d.id, p.id, 'inspired'
from public.meyheroix_deeds d
join public.meyheroix_profiles p on p.id <> d.hero_id
where abs(hashtext(p.id::text || d.id::text)) % 7 = 0
on conflict do nothing;

-- ledger mints (FK order: after deeds, reactions and progress exist) ------
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, note)
select hero_id, 'deed_verified', impact_points, 'deed', id, title
from public.meyheroix_deeds
on conflict do nothing;
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, note)
select op.hero_id, 'objective_completed', o.points, 'objective', o.id, o.title
from public.meyheroix_objective_progress op
join public.meyheroix_objectives o on o.id = op.objective_id
on conflict do nothing;
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, note)
select pr.hero_id, 'challenge_completed', c.bonus_points, 'challenge', c.id, c.title
from public.meyheroix_challenge_progress pr
join public.meyheroix_challenges c on c.id = pr.challenge_id
where pr.status = 'completed'
on conflict do nothing;
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, actor_id, note)
select d.hero_id, 'support_received', 2, 'deed', d.id, r.actor_id, 'Supported: ' || d.title
from public.meyheroix_deed_reactions r
join public.meyheroix_deeds d on d.id = r.deed_id
where r.kind = 'support' and r.actor_id <> d.hero_id
on conflict do nothing;
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, actor_id, note)
select d.hero_id, 'inspired_received', 1, 'deed', d.id, r.actor_id, 'Inspired by: ' || d.title
from public.meyheroix_deed_reactions r
join public.meyheroix_deeds d on d.id = r.deed_id
where r.kind = 'inspired' and r.actor_id <> d.hero_id
on conflict do nothing;

-- welcome notifications for the two demo seats -----------------------------
insert into public.meyheroix_notifications (hero_id, kind, title, body, ref_type)
select id, 'support', 'Your dawn sweep is ringing bells',
  'Heroes across MeyHeroix are supporting your deeds. Check the Heartbeat for the latest.',
  'system'
from public.meyheroix_profiles where slug in ('mara-vales', 'priya-nair');
insert into public.meyheroix_notifications (hero_id, kind, title, body, ref_type)
select id, 'challenge', 'Coastal Guardian: objectives 1-2 banked',
  'Your accepted challenge is moving. Finish the three-bag haul to mint the next 75 impact.',
  'challenge'
from public.meyheroix_profiles where slug = 'priya-nair';

-- hero avatars (also migration 20261211120112)
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/Woman_Oceanside_Junior_Lifeguard_%2833702989533%29.jpg/960px-Woman_Oceanside_Junior_Lifeguard_%2833702989533%29.jpg' where slug = 'mara-vales';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Gardening_activity_in_a_lush_backyard_with_a_man_tending_to_plants.jpg/960px-Gardening_activity_in_a_lush_backyard_with_a_man_tending_to_plants.jpg' where slug = 'theo-okafor';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/US_Navy_040616-N-4808C-021_Food_shelter_employee_Ms._Lorie_Williams%2C_second_from_right%2C_instructs_volunteers_assigned_to_the_amphibious_assault_ship_USS_Tarawa_%28LHA_1%29_on_serving_meals.jpg/960px-thumbnail.jpg' where slug = 'ines-duarte';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/121210-N-YG591-032_%288295099166%29.jpg/960px-121210-N-YG591-032_%288295099166%29.jpg' where slug = 'kenji-mori';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Bilingual_storytime_at_the_Monterey_Public_Library.jpg/960px-Bilingual_storytime_at_the_Monterey_Public_Library.jpg' where slug = 'rosa-jimenez';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Cherry_Point_Commissary_donates_more_than_30%2C000_lbs._to_food_bank_140702-M-SR938-031.jpg/960px-Cherry_Point_Commissary_donates_more_than_30%2C000_lbs._to_food_bank_140702-M-SR938-031.jpg' where slug = 'amara-haddad';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/SaMo_Youth_2017_-_Trail_Repair_Circle_X_Ranch_%2835532140316%29.jpg/960px-SaMo_Youth_2017_-_Trail_Repair_Circle_X_Ranch_%2835532140316%29.jpg' where slug = 'finn-oconn';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Artist_Painter_Woman_Portrait_%2848959401156%29.jpg/960px-Artist_Painter_Woman_Portrait_%2848959401156%29.jpg' where slug = 'priya-nair';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/AufBuchen_planting_Schlachtensee_Berlin_01_Dec_2024_digging_instructions_close-up.jpg/960px-AufBuchen_planting_Schlachtensee_Berlin_01_Dec_2024_digging_instructions_close-up.jpg' where slug = 'leo-martins';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Blood_Donation.jpg/960px-Blood_Donation.jpg' where slug = 'sana-qureshi';
update public.meyheroix_profiles set avatar_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Sikh_Indian_men_cooking_at_volunteer_run_community_kitchen%2C_langar_Goindwal_Sahib.jpg/960px-Sikh_Indian_men_cooking_at_volunteer_run_community_kitchen%2C_langar_Goindwal_Sahib.jpg' where slug = 'marco-ruiz';
update public.meyheroix_profiles set avatar_url = 'https://upload.wikimedia.org/wikipedia/commons/0/02/U.S._Navy_WAVES%2C_Woman_Accepted_for_Volunteer_Emergency_Service_%283333258539%29.jpg' where slug = 'zara-ahmed';
-- MeyHeroix extra deeds: a third timeline entry for six heroes, minted into
-- the ledger in FK order (deeds -> reactions -> ledger), same hash-spread
-- reaction pattern as the main seed. Appended to seed file 05 in step.

insert into public.meyheroix_deeds (id, hero_id, title, story, category, impact_points, commons_query, created_at) values
  ('5d60a742-a080-429a-93e2-0981c9764ead', 'cfec4428-9756-4102-87d1-0cfe954d959e', 'Gull released after ghost-line rescue', 'The harbour-wall gull from last month''s deed went home today — waterproofed, furious, and entirely unimpressed by our emotional support. Released off the pier at dawn with the rehabber''s whole phone tree watching. Fly straight, you menace.', 'Coast', 170, 'seagull release rehabilitation beach', now() - interval '1 day'),
  ('8bfac430-e435-471d-84ad-bc1092fb62c6', 'dfa2bb30-3518-4132-80d8-64583426f9e3', 'Roster board full: 22 night volunteers', 'The Night Watch roster finally hit twenty-two names — every Friday covered through winter. We celebrated with soup, obviously. Reliability recruited at scale: the board is the deed.', 'Community', 190, 'volunteers meeting community hall group', now() - interval '3 days'),
  ('a46986bd-ef84-42fb-a1de-0581c0219858', 'a9945507-176b-463f-8eda-4da748eff6cb', 'Ramp #3 first-season audit', 'One season in: ramp three has logged roughly four hundred beach entries by wheel, sand-buried twice, bashed once by a runaway umbrella (the umbrella lost). Bolts torqued, surface re-gripped, access defended.', 'Community', 140, 'wheelchair user beach promenade', now() - interval '4 days'),
  ('6d7c596b-f997-4620-8310-7f3f6154670c', 'b01a1c4d-60c3-47ba-bf95-5392cc46dc9e', 'Pipe-track steps rebuilt after the rains', 'The rains ate five steps on the pipe track; we rebuilt them with stone from the path itself and gravel from the bakkie. Ankles everywhere send their regards. Trail guardianship is just maintenance with a better name.', 'Nature', 160, 'stone steps trail construction', now() - interval '5 days'),
  ('b38d1243-88dd-40fc-8a76-99bb975ae0d5', '9bb47a84-acd3-446b-8f84-37d02bd0f514', 'Tree 213 and a whole heatwave survived', 'Tree 213 went in on the hottest corner in Sea Point and survived its first heatwave because the café owner waters it like family. Shade accounting: one tree, forty lunches eaten under it last week. Compound interest, leafy.', 'Nature', 130, 'young tree shade street summer', now() - interval '6 days'),
  ('05f937f5-601e-4e67-804b-73486bdf0787', 'da4ac7a1-54de-4140-8c9c-865f49d2f301', 'March audit: every shoe accounted for', 'January convoy, March audit: all 450 backpacks still in service, eleven resoled, two re-zipped, zero lost. The colour-coded spreadsheet remains undefeated. Maintenance is a deed with a longer fuse.', 'Education', 120, 'school backpacks students walking', now() - interval '7 days')
on conflict do nothing;

insert into public.meyheroix_deed_reactions (deed_id, actor_id, kind)
select d.id, p.id, 'support' from public.meyheroix_deeds d
join public.meyheroix_profiles p on p.id <> d.hero_id
where d.id in ('5d60a742-a080-429a-93e2-0981c9764ead','8bfac430-e435-471d-84ad-bc1092fb62c6','a46986bd-ef84-42fb-a1de-0581c0219858','6d7c596b-f997-4620-8310-7f3f6154670c','b38d1243-88dd-40fc-8a76-99bb975ae0d5','05f937f5-601e-4e67-804b-73486bdf0787')
  and abs(hashtext(d.id::text || p.id::text)) % 5 = 0
on conflict do nothing;
insert into public.meyheroix_deed_reactions (deed_id, actor_id, kind)
select d.id, p.id, 'inspired' from public.meyheroix_deeds d
join public.meyheroix_profiles p on p.id <> d.hero_id
where d.id in ('5d60a742-a080-429a-93e2-0981c9764ead','8bfac430-e435-471d-84ad-bc1092fb62c6','a46986bd-ef84-42fb-a1de-0581c0219858','6d7c596b-f997-4620-8310-7f3f6154670c','b38d1243-88dd-40fc-8a76-99bb975ae0d5','05f937f5-601e-4e67-804b-73486bdf0787')
  and abs(hashtext(p.id::text || d.id::text)) % 7 = 0
on conflict do nothing;

insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, note)
select hero_id, 'deed_verified', impact_points, 'deed', id, title
from public.meyheroix_deeds
where id in ('5d60a742-a080-429a-93e2-0981c9764ead','8bfac430-e435-471d-84ad-bc1092fb62c6','a46986bd-ef84-42fb-a1de-0581c0219858','6d7c596b-f997-4620-8310-7f3f6154670c','b38d1243-88dd-40fc-8a76-99bb975ae0d5','05f937f5-601e-4e67-804b-73486bdf0787')
on conflict do nothing;
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, actor_id, note)
select d.hero_id, 'support_received', 2, 'deed', d.id, r.actor_id, 'Supported: ' || d.title
from public.meyheroix_deed_reactions r
join public.meyheroix_deeds d on d.id = r.deed_id
where r.kind = 'support' and r.actor_id <> d.hero_id
  and d.id in ('5d60a742-a080-429a-93e2-0981c9764ead','8bfac430-e435-471d-84ad-bc1092fb62c6','a46986bd-ef84-42fb-a1de-0581c0219858','6d7c596b-f997-4620-8310-7f3f6154670c','b38d1243-88dd-40fc-8a76-99bb975ae0d5','05f937f5-601e-4e67-804b-73486bdf0787')
on conflict do nothing;
insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, actor_id, note)
select d.hero_id, 'inspired_received', 1, 'deed', d.id, r.actor_id, 'Inspired by: ' || d.title
from public.meyheroix_deed_reactions r
join public.meyheroix_deeds d on d.id = r.deed_id
where r.kind = 'inspired' and r.actor_id <> d.hero_id
  and d.id in ('5d60a742-a080-429a-93e2-0981c9764ead','8bfac430-e435-471d-84ad-bc1092fb62c6','a46986bd-ef84-42fb-a1de-0581c0219858','6d7c596b-f997-4620-8310-7f3f6154670c','b38d1243-88dd-40fc-8a76-99bb975ae0d5','05f937f5-601e-4e67-804b-73486bdf0787')
on conflict do nothing;
-- MeyHeroix ledger backfill: mint any reaction whose ledger row is missing
-- (the extra-deeds chunk landed reactions before its inspired/support
-- ledger inserts completed). Idempotent: the (hero, kind, ref, actor)
-- unique indexes swallow anything already minted.

insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, actor_id, note)
select d.hero_id,
       case when r.kind = 'support' then 'support_received' else 'inspired_received' end,
       case when r.kind = 'support' then 2 else 1 end,
       'deed', d.id, r.actor_id,
       case when r.kind = 'support' then 'Supported: ' else 'Inspired by: ' end || d.title
from public.meyheroix_deed_reactions r
join public.meyheroix_deeds d on d.id = r.deed_id
where r.actor_id <> d.hero_id
on conflict do nothing;
