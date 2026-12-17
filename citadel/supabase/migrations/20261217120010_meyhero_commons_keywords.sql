-- MeyHero Commons keywords, probed against the live API 2026-12-17:
-- the seed phrases mostly returned zero search pages (Commons full-text
-- search is picky + rate-limited in bursts). Each replacement below
-- returned raster hits at probe time; the resolver is fail-soft with a
-- 24h cache + one retry, so a flaky hour plates instead of breaking.

update public.meyhero_deeds set commons_query = case title
  when 'Picked up 3 bags at Elegushi Beach' then 'beach cleanup'
  when 'Free coding class for 15 kids' then 'computer class students'
  when 'Donated 20 meals to shelter' then 'charity meals'
  when 'Planted 10 mangroves' then 'mangrove trees'
  when 'Tutored math — JAMB prep' then 'classroom learning students'
  when 'Fixed borehole pump' then 'handpump water'
  when 'Blood donation drive' then 'blood bank donation'
  when 'Clothes swap — 30 items recirculated' then 'clothes swap'
  when 'Park cleanup — 5km run + pick' then 'park cleanup'
  when 'E-waste drop: 12kg' then 'recycling electronics'
  else commons_query
end
where title in (
  'Picked up 3 bags at Elegushi Beach', 'Free coding class for 15 kids',
  'Donated 20 meals to shelter', 'Planted 10 mangroves',
  'Tutored math — JAMB prep', 'Fixed borehole pump', 'Blood donation drive',
  'Clothes swap — 30 items recirculated', 'Park cleanup — 5km run + pick',
  'E-waste drop: 12kg'
);

update public.meyhero_campaigns set commons_query = case title
  when 'Shoreline Sprint — Lagos' then 'beach cleanup'
  when 'Teach Lagos Week' then 'classroom learning students'
  when 'Campaign Heroes — Founding Circle' then 'volunteers group'
  else commons_query
end
where title in (
  'Shoreline Sprint — Lagos', 'Teach Lagos Week',
  'Campaign Heroes — Founding Circle'
);
