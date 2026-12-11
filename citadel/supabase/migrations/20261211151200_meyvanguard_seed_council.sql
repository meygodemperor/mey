-- ============================================================================
-- Migration: meyvanguard_seed_council
-- Purpose:   Seed Council substance — Clause 32 quorums/realms/closing
--            dates on the live issues, a Party Realm constitutional
--            issue, the micro-grid charter, AI proxy positions, extra
--            votes so delegated + proxy weight visibly lands, debate
--            posts, and one closed issue decided BY the tally function.
-- ============================================================================

update public.meyvanguard_issues i set
  status = 'open', realm = 'community', constitutional = false,
  quorum_participants = v.qp, quorum_weight = v.qw,
  closes_at = now() + v.days * interval '1 day',
  proposer_hero_id = h.id
from (values
  ('open-ledger-ward-budget', 'nomsa-d', 3, 100, 21),
  ('borehole-first', 'jan-p', 3, 120, 12),
  ('night-patrol-funding', 'pieter-v', 3, 80, 9)
) as v(slug, hero_slug, qp, qw, days)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where i.slug = v.slug;

insert into public.meyvanguard_issues (slug, title, body, topic, realm, constitutional, quorum_participants, quorum_weight, closes_at, proposer_hero_id, sort_order)
select 'party-watch-values', 'Party Watch: uphold the entrenched values',
  'Constitutional guard vote under Clause 32 — Party Realm, equal weights, two-thirds to carry.',
  'values', 'party', true, 3, 3, now() + interval '14 days', h.id, 4
from public.meyvanguard_heroes h where h.slug = 'nomsa-d'
on conflict (slug) do nothing;

insert into public.meyvanguard_issues (slug, title, body, topic, realm, constitutional, quorum_participants, quorum_weight, closes_at, proposer_hero_id, sort_order)
select 'micro-grid-charter', 'Micro-grid charter for the western wards',
  'Charter the shared micro-grid: community-owned generation, open metering, ward-first tariffs.',
  'energy', 'community', false, 3, 120, now() + interval '28 days', h.id, 5
from public.meyvanguard_heroes h where h.slug = 'jan-p'
on conflict (slug) do nothing;

insert into public.meyvanguard_ai_proxies (slug, label, description) values
  ('steward', 'Steward proxy — votes as you would', 'Ward-first stewardship: backs open ledgers, water and shared grids.'),
  ('ledger', 'Ledger proxy — checks every cent', 'Follows the money: transparent budgets first, abstains on non-ledger calls.')
on conflict (slug) do nothing;

insert into public.meyvanguard_proxy_positions (proxy_slug, issue_id, choice)
select v.proxy, i.id, v.choice
from (values
  ('steward', 'borehole-first', 'for'), ('steward', 'open-ledger-ward-budget', 'for'),
  ('steward', 'micro-grid-charter', 'for'), ('steward', 'party-watch-values', 'for'),
  ('ledger', 'open-ledger-ward-budget', 'for'), ('ledger', 'micro-grid-charter', 'abstain')
) as v(proxy, issue_slug, choice)
join public.meyvanguard_issues i on i.slug = v.issue_slug
on conflict (proxy_slug, issue_id) do nothing;

insert into public.meyvanguard_votes (hero_id, issue_id, choice)
select h.id, i.id, v.choice
from (values
  ('nomsa-d', 'borehole-first', 'for'),
  ('pieter-v', 'night-patrol-funding', 'against'),
  ('nomsa-d', 'party-watch-values', 'for'),
  ('ayanda-m', 'party-watch-values', 'for'),
  ('sipho-n', 'party-watch-values', 'against')
) as v(hero_slug, issue_slug, choice)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
join public.meyvanguard_issues i on i.slug = v.issue_slug
on conflict (hero_id, issue_id) do nothing;

insert into public.meyvanguard_issue_posts (issue_id, hero_id, body)
select i.id, h.id, v.body
from (values
  ('borehole-first', 'jan-p', 'Water first — the mains are older than the roads and the taps prove it every dry week.'),
  ('borehole-first', 'ayanda-m', 'Boreholes yes, but who maintains them in year three? Price the maintenance rota into the charter.'),
  ('open-ledger-ward-budget', 'sara-k', 'Publish the ledger monthly, reconciled — totals a neighbour can check with a phone.')
) as v(issue_slug, hero_slug, body)
join public.meyvanguard_issues i on i.slug = v.issue_slug
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where not exists (select 1 from public.meyvanguard_issue_posts p where p.issue_id = i.id and p.hero_id = h.id and p.body = v.body);

insert into public.meyvanguard_issues (slug, title, body, topic, status, realm, quorum_participants, quorum_weight, proposer_hero_id, sort_order)
select 'adopt-open-ledger-law', 'Adopt the open ledger as ward law',
  'Every ward rand published in the open ledger — carried and closed into the decision ledger.',
  'ledger', 'closed', 'community', 2, 50, h.id, 6
from public.meyvanguard_heroes h where h.slug = 'sara-k'
on conflict (slug) do nothing;

insert into public.meyvanguard_votes (hero_id, issue_id, choice)
select h.id, i.id, 'for'
from (values ('nomsa-d'), ('sara-k')) as v(hero_slug)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
join public.meyvanguard_issues i on i.slug = 'adopt-open-ledger-law'
on conflict (hero_id, issue_id) do nothing;

insert into public.meyvanguard_decisions (issue_id, outcome, for_weight, against_weight, abstain_weight, participants, turnout_weight, quorum_met, reason)
select i.id, 'passed', t.for_w, t.against_w, t.abstain_w, t.participants, t.turnout_w,
  (t.participants >= i.quorum_participants and t.turnout_w >= i.quorum_weight),
  'Carried into the open ledger.'
from public.meyvanguard_issues i
cross join lateral public.meyvanguard_issue_tally(i.id) t
where i.slug = 'adopt-open-ledger-law'
on conflict (issue_id) do nothing;
