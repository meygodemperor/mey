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
