-- ============================================================================
-- Migration: meyvanguard_v2_seeds
-- Purpose:   Founding seeds for the v2 platform (PLAN §10.4) — demo hero
--            profile completion (birth years, places), five Call
--            opportunities (one linked both ways to the patrol-funding
--            matter), thread updates, and a demo personal AI proxy.
--            Marked as founding seeds in UI copy. Idempotent-ish: guards
--            on natural keys so re-runs don't duplicate opportunities.
-- ============================================================================

update public.meyvanguard_heroes h set
  birth_year = case h.slug
    when 'nomsa-d' then 1994 when 'sipho-n' then 2003 when 'pieter-v' then 1988
    when 'ayanda-m' then 1997 when 'jan-p' then 1991 when 'sara-k' then 2001 end,
  province = 'Western Cape',
  city = case h.slug when 'sipho-n' then 'Cape Town' else 'Cape Town' end,
  suburb = case h.slug
    when 'nomsa-d' then 'Bellville' when 'sipho-n' then 'Observatory'
    when 'pieter-v' then 'Durbanville' when 'ayanda-m' then 'Kraaifontein'
    when 'jan-p' then 'Stellenbosch' when 'sara-k' then 'Brackenfell' end,
  app_admin = (h.slug = 'nomsa-d')
where h.slug in ('nomsa-d', 'sipho-n', 'pieter-v', 'ayanda-m', 'jan-p', 'sara-k');

-- ---------------------------------------------------------------- opportunities
insert into public.meyvanguard_opportunities (kind, title, detail, urgency, status, province, city, suburb, agency_id, requester_hero_id)
select 'help-request', 'Burst pipe outside the Bellville clinic gate',
  'Water is running across the pavement by the clinic gate. Needs two heroes with spanners and someone to manage the queue of cars — the council depot says Thursday, the clinic says now.',
  'soon', 'claimed', 'Western Cape', 'Cape Town', 'Bellville',
  (select id from public.meyvanguard_agencies where slug = 'bellville'),
  (select id from public.meyvanguard_heroes where slug = 'sara-k')
where not exists (select 1 from public.meyvanguard_opportunities where title = 'Burst pipe outside the Bellville clinic gate');

insert into public.meyvanguard_opportunities (kind, title, detail, urgency, status, province, city, suburb, agency_id, requester_hero_id)
select 'concern', 'Tap water running brown in Kraaifontein',
  'Three streets report brown tap water since Tuesday. Someone needs to check the reservoir outlet and log which streets are affected — samples, photos, street names.',
  'soon', 'open', 'Western Cape', 'Cape Town', 'Kraaifontein',
  (select id from public.meyvanguard_agencies where slug = 'kraaifontein'),
  (select id from public.meyvanguard_heroes where slug = 'ayanda-m')
where not exists (select 1 from public.meyvanguard_opportunities where title = 'Tap water running brown in Kraaifontein');

insert into public.meyvanguard_opportunities (kind, title, detail, urgency, status, province, city, suburb, agency_id, requester_hero_id)
select 'task', 'Stormwater drain clearing before the rains',
  'The drains along the lower streets are half blocked with sand and litter. A crew of four with rakes and a bakkie, Saturday morning. Coffee provided.',
  'normal', 'in_progress', 'Western Cape', 'Cape Town', 'Durbanville',
  (select id from public.meyvanguard_agencies where slug = 'durbanville'),
  (select id from public.meyvanguard_heroes where slug = 'jan-p')
where not exists (select 1 from public.meyvanguard_opportunities where title = 'Stormwater drain clearing before the rains');

insert into public.meyvanguard_opportunities (kind, title, detail, urgency, status, province, city, suburb, agency_id, requester_hero_id)
select 'help-request', 'Lifts to Groote Schuur for pensioner clinic visits',
  'Two pensioners need lifts to their Thursday clinic appointments and back. Driver with a roadworthy car, patience, and ten minutes early.',
  'normal', 'open', 'Western Cape', 'Cape Town', 'Observatory',
  (select id from public.meyvanguard_agencies where slug = 'observatory'),
  (select id from public.meyvanguard_heroes where slug = 'nomsa-d')
where not exists (select 1 from public.meyvanguard_opportunities where title = 'Lifts to Groote Schuur for pensioner clinic visits');

-- The patrol opportunity links both ways to the funding matter: helping on
-- the Call earns stake in the Council vote (PLAN §4.2).
insert into public.meyvanguard_opportunities (kind, title, detail, urgency, status, province, city, suburb, agency_id, requester_hero_id, source_issue_id)
select 'task', 'Weeknight patrol crew — Observatory',
  'The weeknight patrol needs two more heroes on the rota while the funding matter is debated. Walk the two dark blocks by the station, 19:00–21:00.',
  'soon', 'open', 'Western Cape', 'Cape Town', 'Observatory',
  (select id from public.meyvanguard_agencies where slug = 'observatory'),
  (select id from public.meyvanguard_heroes where slug = 'sipho-n'),
  (select id from public.meyvanguard_issues where slug = 'night-patrol-funding')
where not exists (select 1 from public.meyvanguard_opportunities where title = 'Weeknight patrol crew — Observatory');

update public.meyvanguard_issues i
set source_opportunity_id = o.id
from public.meyvanguard_opportunities o
where i.slug = 'night-patrol-funding' and o.title = 'Weeknight patrol crew — Observatory'
  and i.source_opportunity_id is null;

-- ---------------------------------------------------------------- responders
insert into public.meyvanguard_opportunity_responders (opportunity_id, hero_id, role)
select o.id, h.id, 'owner'
from public.meyvanguard_opportunities o, public.meyvanguard_heroes h
where o.title = 'Burst pipe outside the Bellville clinic gate' and h.slug = 'nomsa-d'
on conflict do nothing;

insert into public.meyvanguard_opportunity_responders (opportunity_id, hero_id, role)
select o.id, h.id, 'responder'
from public.meyvanguard_opportunities o, public.meyvanguard_heroes h
where o.title = 'Stormwater drain clearing before the rains' and h.slug = 'pieter-v'
on conflict do nothing;

insert into public.meyvanguard_opportunity_responders (opportunity_id, hero_id, role)
select o.id, h.id, 'responder'
from public.meyvanguard_opportunities o, public.meyvanguard_heroes h
where o.title = 'Weeknight patrol crew — Observatory' and h.slug = 'sipho-n'
on conflict do nothing;

-- ---------------------------------------------------------------- thread updates
insert into public.meyvanguard_opportunity_updates (opportunity_id, hero_id, body)
select o.id, h.id, 'On it — phoned the depot, they''re sending a valve key by 10. I''ll manage the crossing while the crew works.'
from public.meyvanguard_opportunities o, public.meyvanguard_heroes h
where o.title = 'Burst pipe outside the Bellville clinic gate' and h.slug = 'nomsa-d'
and not exists (select 1 from public.meyvanguard_opportunity_updates where opportunity_id = o.id);

insert into public.meyvanguard_opportunity_updates (opportunity_id, hero_id, body)
select o.id, h.id, 'Drains on the east side clear. Bakkie arrives Saturday 08:00 — bring gloves, I''ll bring coffee.'
from public.meyvanguard_opportunities o, public.meyvanguard_heroes h
where o.title = 'Stormwater drain clearing before the rains' and h.slug = 'jan-p'
and not exists (select 1 from public.meyvanguard_opportunity_updates where opportunity_id = o.id);

-- ---------------------------------------------------------------- demo proxy
-- Nomsa's personal proxy (slug mirrors /api/proxy: own-<first 8 of hero id>).
insert into public.meyvanguard_ai_proxies (slug, label, description, owner_hero_id, enabled, values_text, topic_positions, suggestions)
select 'own-' || left(h.id::text, 8),
  'Nomsa''s proxy',
  'A personal rule-based delegate — votes only from recorded positions, abstains otherwise.',
  h.id, true,
  'Fix water and safety first. Publish every cent. Never spend community money without a vote.',
  '{"water":"for","ledger":"for","safety":"abstain"}'::jsonb,
  '[{"topic":"safety","choice":"for","basedOn":2}]'::jsonb
from public.meyvanguard_heroes h
where h.slug = 'nomsa-d'
on conflict (slug) do nothing;
