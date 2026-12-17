-- MeyFoundry seed part 3a: catalogue suits + armour + glide rig.
-- Photos are Wikimedia Commons cosplay/reference illustrations from
-- the in-repo character manifests (characters/*/inspiration/), served
-- via direct 960px thumb URLs (patched 2026-12-17 after FilePath
-- redirects rendered blank in-browser; DB + file patched together)
-- and labelled with author + licence.
-- Audit note: portrait full-body references; cards centre-crop.

insert into public.meyfoundry_items (slug, name, kind, description, specs, price_cents, photo_url, photo_source, photo_credit, commons_query, created_by) values
  ('sentinel-flight-suit', 'Sentinel Flight Suit', 'suit',
   'Full flight suit with cape hardpoints, padded plasteel shell and rescue harness. The factory flagship build.',
   '{"power": "cell-fed servos", "weight": "18 kg", "cover": "full body"}'::jsonb, 485000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Smiling_Superman.jpg/960px-Smiling_Superman.jpg', 'commons',
   'greyloch, CC BY-SA 2.0 (Wikimedia Commons)',
   'MeyFoundry character reference manifest: characters/superman/inspiration (Smiling Superman.jpg)',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('nightwatch-tactical-suit', 'Nightwatch Tactical Suit', 'suit',
   'Low-signature urban suit: aramid weave under plasteel plate, utility belt hardpoints, blackout finish.',
   '{"power": "none (passive)", "weight": "11 kg", "cover": "full body"}'::jsonb, 320000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Batman_Cosplay_-_Dragon_Con_2012.jpg/960px-Batman_Cosplay_-_Dragon_Con_2012.jpg', 'commons',
   'Andrew Guyton (disavian), CC BY-SA 2.0 (Wikimedia Commons)',
   'MeyFoundry character reference manifest: characters/batman/inspiration (Batman Cosplay - Dragon Con 2012.jpg)',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('star-service-suit', 'Star Service Suit', 'suit',
   'Ceremonial service suit with reinforced weave and parade plate — built for public rescue work.',
   '{"power": "none (passive)", "weight": "9 kg", "cover": "full body"}'::jsonb, 265000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Captain_America_Cosplayer.jpg/960px-Captain_America_Cosplayer.jpg', 'commons',
   'Chris Favero, CC BY-SA 2.0 (Wikimedia Commons)',
   'MeyFoundry character reference manifest: characters/god-emperor/inspiration (Captain America Cosplayer.jpg)',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('amazon-ceremonial-armour', 'Amazon Ceremonial Armour', 'armor',
   'Ceramic-tile ceremonial armour over aramid weave: tiara plate, vambraces and cuirass, parade weight.',
   '{"power": "none (passive)", "weight": "14 kg", "cover": "torso + vambraces"}'::jsonb, 298000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/WonderCon_2019_-_Wonder_Woman_Cosplay_01.jpg/960px-WonderCon_2019_-_Wonder_Woman_Cosplay_01.jpg', 'commons',
   'William Tung, CC BY-SA 2.0 (Wikimedia Commons)',
   'MeyFoundry character reference manifest: characters/wonder-woman/inspiration (WonderCon 2019 - Wonder Woman Cosplay 01.jpg)',
   'f00df00d-0000-4000-8000-0000000000a1'),
  ('wing-cap-glide-rig', 'Wing-Cap Glide Rig', 'gadget',
   'Cape-mounted glide rig: carbon battens, quick-release harness, rated for rooftop-to-street descents.',
   '{"power": "none (passive)", "weight": "4 kg", "cover": "cape"}'::jsonb, 142000,
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Flying_Superman.jpg/960px-Flying_Superman.jpg', 'commons',
   'J F Willis, CC BY-SA 2.0 (Wikimedia Commons)',
   'MeyFoundry character reference manifest: characters/superman/inspiration (Flying Superman.jpg)',
   'f00df00d-0000-4000-8000-0000000000a1')
on conflict (slug) do nothing;
