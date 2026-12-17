-- MeySaviour seed core (FK order: profiles -> teams -> profile team link ->
-- incidents -> candidates). Demo seat ids match scripts/seed-auth.mjs.
-- Timestamps are relative to now() so listings never go stale.

insert into public.meysaviour_profiles (user_id, role, display_name, home_base) values
  ('d15ad15a-d15a-415a-815a-d15ad15ad15a', 'coordinator', 'Naledi K.', 'Cape Town depot'),
  ('d15bd15b-d15b-415b-815b-d15bd15bd15b', 'responder', 'Sipho M.', 'Cape Town depot')
on conflict (user_id) do nothing;

insert into public.meysaviour_teams (id, name, base_area, skills, availability, capacity_people, lead_name, lead_user_id, notes) values
  ('5a120001-0001-4512-8512-000000000001', 'Rescue Alpha', 'Cape Town, Western Cape',
    array['swift-water rescue', 'rope access', 'debris clearance'], 'deployed', 24, 'B. Daniels', null,
    'First-response water rescue crew; boat trailer + pumps staged at the central depot.'),
  ('5a120002-0002-4512-8512-000000000002', 'Medical Two', 'Cape Town, Western Cape',
    array['triage', 'trauma care', 'pharmacy and cold chain'], 'deployed', 12, 'Dr P. Naidoo', null,
    'Clinic support and casualty triage post.'),
  ('5a120003-0003-4512-8512-000000000003', 'Logistics Convoy', 'Durban, KwaZulu-Natal',
    array['transport', 'fuel resupply', 'warehousing'], 'deployed', 9, 'T. Okafor', null,
    'Two trucks + fuel bowser; runs depot-to-shelter shuttles.'),
  ('5a120004-0004-4512-8512-000000000004', 'Shelter and Water', 'Cape Town, Western Cape',
    array['shelter management', 'water purification', 'sanitation'], 'standby', 16, 'Sipho M.',
    'd15bd15b-d15b-415b-815b-d15bd15bd15b',
    'Sets up halls, chlorinates water points, runs occupancy boards.')
on conflict (id) do nothing;

update public.meysaviour_profiles
set team_id = '5a120004-0004-4512-8512-000000000004'
where user_id = 'd15bd15b-d15b-415b-815b-d15bd15bd15b';

insert into public.meysaviour_incidents
  (id, code, title, kind, status, severity, area_name, lat, lng, summary, needs_summary,
   people_affected, source, reporter_label, created_at, updated_at) values
  ('5a110001-0001-4511-8511-000000000001', 'INC-CT-2601', 'Cape Town winter storm flooding',
    'storm', 'active', 4, 'Cape Town, Western Cape', -33.924900, 18.424100,
    'Cold-front storm: flooded low-lying suburbs, power cuts in three wards, road closures along the coast road.',
    'Swift-water rescue, medical post by the harbour clinics, dry shelter beds (target 800), drinking water points.',
    12400, 'coordinator', 'Naledi K. (coordinator)', now() - interval '2 days', now() - interval '3 hours'),
  ('5a110002-0002-4511-8511-000000000002', 'INC-DB-2602', 'Durban flood response',
    'flood', 'triaged', 3, 'Durban, KwaZulu-Natal', -29.858700, 31.021800,
    'Umgeni catchment flooding after overnight rain; informal settlements along the riverbank inundated.',
    'Transport for evacuation, dry food parcels, blankets, welfare checks on elderly residents.',
    6200, 'gdacs', 'GDACS candidate accepted by coordinator', now() - interval '1 day', now() - interval '5 hours'),
  ('5a110003-0003-4511-8511-000000000003', 'INC-GE-2511', 'George warehouse fire',
    'fire', 'contained', 2, 'George, Western Cape', -33.955000, 22.460000,
    'Fire at a distribution warehouse; surrounding small businesses evacuated, no injuries reported.',
    'Shelter support for displaced shop staff households; stock loss paperwork.',
    340, 'coordinator', 'Naledi K. (coordinator)', now() - interval '9 days', now() - interval '2 days'),
  ('5a110004-0004-4511-8511-000000000004', 'INC-MT-2603', 'Mthatha clinic water outage',
    'medical', 'reported', 2, 'Mthatha, Eastern Cape', -31.588900, 28.784400,
    'Clinic reports no municipal water since Tuesday; dialysis unit requests a bowser and purification support.',
    'Water bowser, purification unit, basic hygiene kits.',
    180, 'public', 'Clinic sister on duty (public report)', now() - interval '4 hours', now() - interval '4 hours'),
  ('5a110005-0005-4511-8511-000000000005', 'INC-MK-2509', 'Makhanda storm shelter support',
    'shelter', 'closed', 2, 'Makhanda, Eastern Cape', -33.310000, 26.530000,
    'Storm-damaged roofing left households in two streets without dry shelter for a weekend.',
    'Completed: emergency shelter, hot meals, repair-material handout.',
    210, 'coordinator', 'Naledi K. (coordinator)', now() - interval '21 days', now() - interval '14 days')
on conflict (id) do nothing;

insert into public.meysaviour_gdacs_candidates
  (id, guid, event_type, alert_level, title, description, area_name, lat, lng, country, event_at, link, status, accepted_incident_id) values
  ('5a1b0001-0001-451b-851b-000000000001', 'GDACSEED_FLOOD_2602', 'Flood', 'Orange',
    'Orange flood in the Umgeni catchment, KwaZulu-Natal',
    'Flood alert from the GDACS feed shape: river levels above bankfull near Durban; population in the footprint requires coordinator verification.',
    'uMgungundlovu District, KwaZulu-Natal', -29.600000, 30.900000, 'South Africa',
    now() - interval '1 day', 'https://www.gdacs.org/', 'accepted', '5a110002-0002-4511-8511-000000000002'),
  ('5a1b0002-0002-451b-851b-000000000002', 'GDACSEED_TC_2604', 'TropicalCyclone', 'Orange',
    'Orange tropical cyclone approach, Mozambique Channel',
    'GDACS candidate pending coordinator review. Outside the current response area; verify track before any acceptance.',
    'Mozambique Channel', -18.200000, 42.500000, 'Mozambique',
    now() - interval '6 hours', 'https://www.gdacs.org/', 'pending', null),
  ('5a1b0003-0003-451b-851b-000000000003', 'GDACSEED_EQ_2605', 'Earthquake', 'Green',
    'Green earthquake offshore, no people affected in 100 km',
    'Minor offshore event; recorded here so coordinators can reject it with the reason on file.',
    'South Sandwich Islands Region', -58.947300, -25.635500, 'South Sandwich Islands',
    now() - interval '3 hours', 'https://www.gdacs.org/', 'pending', null)
on conflict (guid) do nothing;
