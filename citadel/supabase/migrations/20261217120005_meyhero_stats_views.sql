-- MeyHero derived rank: everything on a hero card/board is summed from
-- meyhero_ledger HERE in SQL — points are never stored twice. Level is a
-- threshold ladder over all-time points; streak is the trailing run of
-- consecutive mint days (Africa/Johannesburg dates) ending today/yesterday
-- via the gaps-and-islands trick. security_invoker keeps RLS in force.

create function public.meyhero_streak(hero uuid)
returns int language sql stable set search_path = '' as $$
  with days as (
    -- any day that earned points keeps the streak alive (founding history
    -- compresses past verified deeds into adjust-kind grant days)
    select distinct (created_at at time zone 'Africa/Johannesburg')::date as d
    from public.meyhero_ledger
    where hero_id = hero and points > 0
  ), tagged as (
    select d, d - (row_number() over (order by d))::int as grp from days
  ), runs as (
    select max(d) as last_day, count(*)::int as len from tagged group by grp
  )
  select coalesce(max(case
    when last_day >= (now() at time zone 'Africa/Johannesburg')::date - 1
    then len else 0 end), 0)
  from runs
$$;

create or replace view public.meyhero_hero_stats
with (security_invoker = true) as
select
  p.id as hero_id,
  coalesce(sum(l.points), 0)::int as all_points,
  coalesce(sum(l.points) filter (where l.created_at >= now() - interval '7 days'), 0)::int as week_points,
  count(*) filter (where l.kind = 'mint')::int as verified_mints,
  public.meyhero_streak(p.id) as streak_days,
  case
    when coalesce(sum(l.points), 0) >= 3350 then 12
    when coalesce(sum(l.points), 0) >= 2800 then 11
    when coalesce(sum(l.points), 0) >= 2300 then 10
    when coalesce(sum(l.points), 0) >= 1850 then 9
    when coalesce(sum(l.points), 0) >= 1450 then 8
    when coalesce(sum(l.points), 0) >= 1100 then 7
    when coalesce(sum(l.points), 0) >= 820 then 6
    when coalesce(sum(l.points), 0) >= 580 then 5
    when coalesce(sum(l.points), 0) >= 380 then 4
    when coalesce(sum(l.points), 0) >= 220 then 3
    when coalesce(sum(l.points), 0) >= 100 then 2
    else 1
  end as level
from public.meyhero_profiles p
left join public.meyhero_ledger l on l.hero_id = p.id
group by p.id;

-- The board: only heroes with points rank (witness-only neighbours hold
-- profiles but no ledger rows and stay off the rankings).
create or replace view public.meyhero_rankings
with (security_invoker = true) as
select s.hero_id, s.all_points, s.week_points, s.verified_mints, s.streak_days, s.level
from public.meyhero_hero_stats s
where s.all_points > 0;
