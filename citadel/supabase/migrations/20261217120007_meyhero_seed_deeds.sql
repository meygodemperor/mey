-- MeyHero founding deeds: the exact ten from the front-door data.ts
-- (titles, tags, places, proposed points, quorums), dated as the live
-- page showed them (2h … 3d). Verified-at-quorum deeds are the verified
-- five; their mints land in migration 08 so the board derives from the
-- ledger. Photos resolve from commons_query at render (fail-soft plate).

insert into public.meyhero_deeds
  (author_id, title, body, place, tags, hp_proposed, quorum, status,
   commons_query, verified_at, created_at)
select p.id, d.title, d.body, d.place, d.tags, d.hp, d.q,
  case when d.verified then 'verified' else 'pending' end,
  d.commons,
  case when d.verified then now() - d.age - interval '1 hour' else null end,
  now() - d.age
from (
  values
    ('adaeze-o', 'Picked up 3 bags at Elegushi Beach',
      'Three bags of bottles and nets out of the surf line before the tide took them back.',
      'Lagos', array['Ocean','Cleanup'], 45, 10, true, 'beach cleanup volunteers', interval '2 hours'),
    ('tunde-b', 'Free coding class for 15 kids',
      'Fifteen kids, six donated laptops, one very patient afternoon in Yaba.',
      'Yaba', array['Teach','Youth'], 80, 15, true, 'kids coding class laptop', interval '4 hours'),
    ('mia-k', 'Donated 20 meals to shelter',
      'Hot meals for twenty at the Surulere shelter — jollof, and seconds for everyone.',
      'Surulere', array['Food','Donate'], 60, 10, false, 'food donation volunteers kitchen', interval '6 hours'),
    ('leo-d', 'Planted 10 mangroves',
      'Ten red mangrove propagules in Lekki mud. Roots down, storms out.',
      'Lekki', array['Climate','Trees'], 50, 10, true, 'mangrove planting seedlings', interval '8 hours'),
    ('sara-a', 'Tutored math — JAMB prep',
      'Quadratic equations until the whole study group could smell the exam answers.',
      'Ikeja', array['Teach'], 40, 8, false, 'students math tutoring classroom', interval '1 day'),
    ('emeka-n', 'Fixed borehole pump',
      'New seals, cleared intake, water running again for the whole Ajegunle block.',
      'Ajegunle', array['Water','Repair'], 70, 10, false, 'borehole water pump repair', interval '1 day'),
    ('zara-m', 'Blood donation drive',
      'Twenty-two donors on Victoria Island. The clinic fridge is full again.',
      'Victoria Island', array['Health'], 100, 15, true, 'blood donation drive volunteers', interval '2 days'),
    ('adaeze-o', 'Clothes swap — 30 items recirculated',
      'Thirty garments found new owners instead of the landfill by Sunday.',
      'Lagos', array['Reuse'], 35, 8, false, 'clothes swap charity community', interval '2 days'),
    ('tunde-b', 'Park cleanup — 5km run + pick',
      'Ran the 5km loop picking litter the whole way round Agodi. Breathing hard, parks clean.',
      'Ibadan', array['Fitness','Cleanup'], 30, 8, false, 'park cleanup volunteers outdoors', interval '3 days'),
    ('leo-d', 'E-waste drop: 12kg',
      'Twelve kilos of dead phones and cables handed in for proper recycling.',
      'Lagos', array['Recycle'], 55, 10, true, 'electronic waste recycling drop', interval '3 days')
) as d(slug, title, body, place, tags, hp, q, verified, commons, age)
join public.meyhero_profiles p on p.slug = d.slug
on conflict do nothing;
