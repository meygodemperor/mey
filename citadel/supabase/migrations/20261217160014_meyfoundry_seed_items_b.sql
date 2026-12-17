-- MeyFoundry seed part 3b: catalogue gadgets + tool. Commons winners
-- audited 2026-12-17 (curl probe, sequential): image/* landscape with
-- dimensions recorded in commons_query. The exoframe/jetpack searches
-- answered cirrussearch-too-busy twice, so those two honestly seed
-- photo_source 'none' — the UI upload path fills them later.

insert into public.meyfoundry_items (slug, name, kind, description, specs, price_cents, photo_url, photo_source, photo_credit, commons_query, created_by) values
  ('myoelectric-arm-unit', 'Myoelectric Arm Unit', 'gadget',
   'Brain-controlled prosthetic arm unit: EMG input board, servo wrist, plasteel shell plates.',
   '{"power": "2 power cells", "weight": "3 kg", "cover": "one arm"}'::jsonb, 210000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Brain-Controlled_Prosthetic_Arm_2.jpg/960px-Brain-Controlled_Prosthetic_Arm_2.jpg', 'commons',
   'U.S. Food and Drug Administration (FDA), public domain (Wikimedia Commons)',
   'prosthetic arm — audited 1000x666 jpeg landscape 2026-12-17',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('carbon-weave-flight-cape', 'Carbon Weave Flight Cape', 'gadget',
   'Woven carbon flight cape: stiffened weave, heat-sealed edges, harness hardpoints.',
   '{"power": "none (passive)", "weight": "2 kg", "cover": "cape"}'::jsonb, 86000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Woven_carbon_fiber_fabric.jpg/960px-Woven_carbon_fiber_fabric.jpg', 'commons',
   'Acheolg, CC BY-SA 4.0 (Wikimedia Commons)',
   'carbon fiber fabric — audited 5504x4128 jpeg landscape 2026-12-17',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('foundry-weld-helmet', 'Foundry Weld Helmet', 'tool',
   'Auto-darkening weld helmet with spare ceramic face plates. Bench tool, not rescue gear.',
   '{"power": "1 cell", "weight": "1 kg", "cover": "face"}'::jsonb, 24000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Baliwagenyo_welder_with_green_hard_hat_working_atop_a_petrol_station_metal_structure_01.jpg/960px-Baliwagenyo_welder_with_green_hard_hat_working_atop_a_petrol_station_metal_structure_01.jpg', 'commons',
   'FBenjr123, CC BY-SA 4.0 (Wikimedia Commons)',
   'welding helmet worker — audited 5184x3888 jpeg landscape 2026-12-17',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('servo-exoframe', 'Servo Exoframe', 'gadget',
   'Full-body servo exoframe: four actuators, power-cell backpack, load-rated for rubble work.',
   '{"power": "4 power cells", "weight": "26 kg", "cover": "full body frame"}'::jsonb, 640000,
   null, 'none', '',
   'exoskeleton robot — Commons search busy at audit (2026-12-17), photo pending',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('personal-lift-jetpack', 'Personal Lift Jetpack', 'gadget',
   'Personal lift pack: twin cells, titanium frame, short-hop rated vertical lift.',
   '{"power": "6 power cells", "weight": "22 kg", "cover": "backpack"}'::jsonb, 720000,
   null, 'none', '',
   'jetpack — Commons search busy at audit (2026-12-17), photo pending',
   'f00df00d-0000-4000-8000-0000000000a1')
on conflict (slug) do nothing;
