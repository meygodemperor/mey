-- MeyHero founding board: the seven heroes from the front-door data.ts,
-- plus 24 named neighbourhood witnesses so every seed attestation count is
-- a real distinct-hero row (attestations are unique per deed+hero).
-- Adaeze + Tunde carry the demo seats (user_id linked by seed-auth script).

insert into public.meyhero_profiles (slug, handle, display_name, city, path, bio) values
  ('adaeze-o', '@ada_does_good', 'Adaeze O.', 'Lagos', 'Guardian',
    'Beach guardian — if it washes up, it goes home with her.'),
  ('tunde-b', '@tunde_cleans', 'Tunde B.', 'Yaba', 'Warden',
    'Codes with kids by day, cleans parks by weekend.'),
  ('mia-k', '@mia_feeds', 'Mia K.', 'Surulere', 'Spark',
    'Nobody in Surulere eats alone on Mia''s watch.'),
  ('leo-d', '@leo_plants', 'Leo D.', 'Lekki', 'Warden',
    'Mangroves, e-waste, anything the tide leaves behind.'),
  ('sara-a', '@sara_teaches', 'Sara A.', 'Ikeja', 'Sage',
    'JAMB maths, explained until it clicks.'),
  ('emeka-n', '@emeka_builds', 'Emeka N.', 'Ajegunle', 'Guardian',
    'If it pumps, flows or lights up in Ajegunle, Emeka fixed it.'),
  ('zara-m', '@zara_cares', 'Zara M.', 'Victoria Island', 'Spark',
    'Runs the blood drives half the island queues for.')
on conflict (slug) do nothing;

insert into public.meyhero_profiles (slug, handle, display_name, city, path)
select 'neighbour-' || lpad(n::text, 2, '0'),
       '@neighbour' || lpad(n::text, 2, '0'),
       nm, 'Lagos', 'Guardian'
from unnest(array[
  'Chidi O.','Funke A.','Ibrahim S.','Ngozi E.','Segun B.','Blessing A.',
  'Kelechi N.','Yetunde O.','Musa B.','Halima Y.','Tope A.','Bisi F.',
  'Uche M.','Sandra I.','Yusuf H.','Temi A.','Efe O.','Damilola R.',
  'Zainab K.','Oluwaseun T.','Amaka V.','Femi G.','Risi L.','Kunle P.'
]) with ordinality as t(nm, n)
on conflict (slug) do nothing;
