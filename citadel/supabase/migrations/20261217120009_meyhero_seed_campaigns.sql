-- MeyHero founding campaigns + squads: the celebrity-campaign funnel's
-- first three missions, each with its squad crew. Founding heroes are
-- pre-joined to the squads their seeded deeds belong to (real signup rows).

insert into public.meyhero_campaigns (title, brief, target_kind, commons_query) values
  ('Shoreline Sprint — Lagos',
   'Twelve beaches in one month. Log a shoreline deed, bring a photo, get your neighbours to attest. The Sprint squad hits Elegushi first.',
   'cleanup', 'beach cleanup volunteers'),
  ('Teach Lagos Week',
   'One week, every neighbourhood classroom. Tutor, mentor, run a free class — Sage deeds double as campaign hours.',
   'teaching', 'students tutoring classroom'),
  ('Campaign Heroes — Founding Circle',
   'Influencers and celebrities: trade one feed post for one real deed. Apply, get accepted, and your hero profile joins the founding board — ranked by verified deeds like everyone else.',
   'creators', 'community volunteers group portrait')
on conflict do nothing;

insert into public.meyhero_squads (campaign_id, name, brief)
select c.id, s.name, s.brief
from (
  values
    ('Shoreline Sprint — Lagos', 'Shoreline Sprint Squad',
     'Adaeze and Leo run the beach line. Bring bags, gloves and proof photos.'),
    ('Teach Lagos Week', 'Teach Lagos Crew',
     'Tunde codes, Sara drills maths. Study groups of two or more count double-armour.'),
    ('Campaign Heroes — Founding Circle', 'Founding Circle Squad',
     'Campaign heroes crew up with founding heroes for their first verified deeds.')
) as s(campaign_title, name, brief)
join public.meyhero_campaigns c on c.title = s.campaign_title
on conflict do nothing;

insert into public.meyhero_squad_signups (squad_id, hero_id)
select s.id, p.id
from (values
  ('Shoreline Sprint Squad', 'adaeze-o'),
  ('Shoreline Sprint Squad', 'leo-d'),
  ('Shoreline Sprint Squad', 'zara-m'),
  ('Teach Lagos Crew', 'tunde-b'),
  ('Teach Lagos Crew', 'sara-a'),
  ('Founding Circle Squad', 'mia-k'),
  ('Founding Circle Squad', 'emeka-n')
) as j(squad_name, slug)
join public.meyhero_squads s on s.name = j.squad_name
join public.meyhero_profiles p on p.slug = j.slug
on conflict do nothing;
