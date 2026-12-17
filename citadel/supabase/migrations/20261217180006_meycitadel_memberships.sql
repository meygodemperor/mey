-- meycitadel memberships: tiers derived from stays (no stored tier to
-- drift). N = completed+current room-nights. Renewal = last stay end
-- + 180 days; guests with no stays renew on their join date + 180d.
create or replace view public.meycitadel_memberships
with (security_invoker = true) as
select
  p.id as profile_id,
  p.display_name,
  p.kind,
  count(b.id) filter (where b.status in ('confirmed', 'checked_in', 'checked_out')) as stays,
  coalesce(sum((b.check_out - b.check_in))
    filter (where b.status in ('confirmed', 'checked_in', 'checked_out')), 0) as nights,
  max(b.check_out) filter (where b.status = 'checked_out') as last_stay_end,
  case
    when coalesce(sum((b.check_out - b.check_in))
      filter (where b.status in ('confirmed', 'checked_in', 'checked_out')), 0) >= 22 then 'Sanctuary Keeper'
    when coalesce(sum((b.check_out - b.check_in))
      filter (where b.status in ('confirmed', 'checked_in', 'checked_out')), 0) >= 7 then 'Regular'
    when coalesce(sum((b.check_out - b.check_in))
      filter (where b.status in ('confirmed', 'checked_in', 'checked_out')), 0) >= 1 then 'Resident'
    else 'Day Guest'
  end as tier,
  coalesce(max(b.check_out) filter (where b.status = 'checked_out'),
           p.created_at::date) + 180 as renews_on
from public.meycitadel_profiles p
left join public.meycitadel_bookings b on b.profile_id = p.id
group by p.id, p.display_name, p.kind, p.created_at;
