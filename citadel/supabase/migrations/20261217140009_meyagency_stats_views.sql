-- MeyAgency derived views: balances and hero stats are SUMS over the
-- append-only ledger, never stored columns. The leaderboard derives
-- from meyagency_hero_stats (earned = mints + payouts); season windows
-- filter the ledger by created_at in the app query.

create or replace view public.meyagency_balances as
select
  profile_id,
  coalesce(sum(points), 0)::int as balance
from public.meyagency_ledger
group by profile_id;

create or replace view public.meyagency_hero_stats as
select
  p.id as hero_id,
  coalesce(b.balance, 0) as balance,
  coalesce(sum(l.points) filter (where l.kind in ('mint', 'payout')), 0)::int as earned,
  coalesce(sum(l.points) filter (where l.kind = 'mint'), 0)::int as minted,
  coalesce(sum(l.points) filter (where l.kind = 'payout'), 0)::int as won,
  coalesce(-sum(l.points) filter (where l.kind = 'stake'), 0)::int as staked,
  (select count(*)::int from public.meyagency_acceptances a
    where a.hero_id = p.id and a.status = 'completed') as quests_done,
  (select count(*)::int from public.meyagency_stakes s
    where s.profile_id = p.id and s.status = 'won') as stakes_won
from public.meyagency_profiles p
left join public.meyagency_balances b on b.profile_id = p.id
left join public.meyagency_ledger l on l.profile_id = p.id
group by p.id, b.balance;
