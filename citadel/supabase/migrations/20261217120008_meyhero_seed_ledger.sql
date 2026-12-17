-- MeyHero founding ledger: (1) real attestation rows for every seed count
-- (distinct witness neighbours), (2) one mint per verified deed at its
-- proposed points, (3) founding-history grants (kind='adjust') spread over
-- each hero's streak days so the SQL-derived board reproduces the
-- front-door numbers exactly: week (207/197/160/148/141/120/115) and
-- all-time (1240/1180/960/890/845/720/690), streaks (12/21/8/5/15/3/9).
-- Level derives from all_points by the ladder in migration 05.

-- (1) attestation rows -------------------------------------------------------
insert into public.meyhero_attestations (deed_id, hero_id, created_at)
select d.id, n.hero_id, d.created_at + interval '20 minutes'
from (
  values
    ('Picked up 3 bags at Elegushi Beach', 12),
    ('Free coding class for 15 kids', 18),
    ('Donated 20 meals to shelter', 8),
    ('Planted 10 mangroves', 11),
    ('Tutored math — JAMB prep', 6),
    ('Fixed borehole pump', 9),
    ('Blood donation drive', 22),
    ('Clothes swap — 30 items recirculated', 5),
    ('Park cleanup — 5km run + pick', 7),
    ('E-waste drop: 12kg', 10)
) as c(title, attests)
join public.meyhero_deeds d on d.title = c.title and d.created_at > now() - interval '7 days'
join (
  select id as hero_id,
         row_number() over (order by slug) as rn
  from public.meyhero_profiles
  where slug like 'neighbour-%'
) n on n.rn <= c.attests
on conflict do nothing;

-- (2) verified-deed mints -----------------------------------------------------
insert into public.meyhero_ledger (hero_id, deed_id, kind, points, note, created_at)
select author_id, id, 'mint', hp_proposed, 'Verified deed', verified_at
from public.meyhero_deeds
where status = 'verified';

-- (3) founding history grants over streak days -------------------------------
do $$
declare
  r record;
  verified_week int;
  week_grant int;
  old_grant int;
  week_days int;
  base int;
  rem int;
  i int;
begin
  for r in select * from (values
    ('adaeze-o', 1240, 207, 12),
    ('tunde-b', 1180, 197, 21),
    ('mia-k', 960, 160, 8),
    ('leo-d', 890, 148, 5),
    ('sara-a', 845, 141, 15),
    ('emeka-n', 720, 120, 3),
    ('zara-m', 690, 115, 9)
  ) as t(slug, all_points, week_points, streak)
  loop
    if exists (
      select 1 from public.meyhero_ledger l
      join public.meyhero_profiles p on p.id = l.hero_id
      where p.slug = r.slug and l.kind = 'adjust'
    ) then
      continue;
    end if;
    select coalesce(sum(hp_proposed), 0) into verified_week
      from public.meyhero_deeds d
      join public.meyhero_profiles p on p.id = d.author_id
      where p.slug = r.slug and d.status = 'verified'
        and d.verified_at >= now() - interval '7 days';
    week_grant := r.week_points - verified_week;
    old_grant := r.all_points - r.week_points;
    week_days := least(r.streak, 7);
    if week_days > 0 and week_grant > 0 then
      base := week_grant / week_days;
      rem := week_grant % week_days;
      for i in 0 .. week_days - 1 loop
        insert into public.meyhero_ledger (hero_id, kind, points, note, created_at)
        select p.id, 'adjust',
               base + case when i = 0 then rem else 0 end,
               'Founding board grant', now() - (i * interval '1 day')
        from public.meyhero_profiles p where p.slug = r.slug;
      end loop;
    end if;
    if r.streak > 7 and old_grant > 0 then
      base := old_grant / (r.streak - 7);
      rem := old_grant % (r.streak - 7);
      for i in 7 .. r.streak - 1 loop
        insert into public.meyhero_ledger (hero_id, kind, points, note, created_at)
        select p.id, 'adjust',
               base + case when i = 7 then rem else 0 end,
               'Founding board grant', now() - (i * interval '1 day')
        from public.meyhero_profiles p where p.slug = r.slug;
      end loop;
    elsif old_grant > 0 then
      insert into public.meyhero_ledger (hero_id, kind, points, note, created_at)
      select p.id, 'adjust', old_grant, 'Founding board grant',
             now() - ((r.streak + 7) * interval '1 day')
      from public.meyhero_profiles p where p.slug = r.slug;
    end if;
  end loop;
end $$;
