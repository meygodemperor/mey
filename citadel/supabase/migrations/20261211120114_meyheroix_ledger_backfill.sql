-- MeyHeroix ledger backfill: mint any reaction whose ledger row is missing
-- (the extra-deeds chunk landed reactions before its inspired/support
-- ledger inserts completed). Idempotent: the (hero, kind, ref, actor)
-- unique indexes swallow anything already minted.

insert into public.meyheroix_impact_ledger (hero_id, kind, points, ref_type, ref_id, actor_id, note)
select d.hero_id,
       case when r.kind = 'support' then 'support_received' else 'inspired_received' end,
       case when r.kind = 'support' then 2 else 1 end,
       'deed', d.id, r.actor_id,
       case when r.kind = 'support' then 'Supported: ' else 'Inspired by: ' end || d.title
from public.meyheroix_deed_reactions r
join public.meyheroix_deeds d on d.id = r.deed_id
where r.actor_id <> d.hero_id
on conflict do nothing;
