-- ============================================================================
-- Migration: meyvanguard_council_tally
-- Purpose:   SQL tally projection — meyvanguard_weight (Community
--            clamped 1..100 from stake/competence/trust/age; Party
--            always 1) and meyvanguard_issue_tally (direct votes +
--            delegated weight resolved transitively, topic-specific
--            delegation before general, proxy positions for AI
--            delegations, cycle-guarded). The UI reads this RPC; the
--            same function recomputes coordinator-side.
-- ============================================================================

create or replace function public.meyvanguard_weight(p_hero uuid, p_realm text)
returns integer language sql stable set search_path = '' as $$
  select case
    when p_realm = 'party' then 1
    else greatest(1, least(100, round(
      0.40 * h.stake + 0.30 * h.competence + 0.20 * h.trust_score + least(h.age_years, 20))::int))
  end
  from public.meyvanguard_heroes h where h.id = p_hero;
$$;
comment on function public.meyvanguard_weight(uuid, text) is
  'Clause 32 weight — Community 1..100 from stake/competence/trust/age; Party realm equal (1).';

create or replace function public.meyvanguard_issue_tally(p_issue_id uuid)
returns table (for_w integer, against_w integer, abstain_w integer,
               participants integer, turnout_w integer, delegated_w integer, direct_count integer)
language plpgsql stable set search_path = '' as $$
declare
  iss record; h record; del record;
  pw integer; ch text; cur uuid; hops integer; visited uuid[];
begin
  for_w := 0; against_w := 0; abstain_w := 0;
  participants := 0; delegated_w := 0; direct_count := 0;
  select * into iss from public.meyvanguard_issues i where i.id = p_issue_id;
  if not found then return next; return; end if;
  for h in select id from public.meyvanguard_heroes loop
    pw := public.meyvanguard_weight(h.id, iss.realm);
    if pw is null then continue; end if;
    select v.choice into ch from public.meyvanguard_votes v
      where v.hero_id = h.id and v.issue_id = p_issue_id;
    if ch is not null then
      direct_count := direct_count + 1; participants := participants + 1;
      if ch = 'for' then for_w := for_w + pw;
      elsif ch = 'against' then against_w := against_w + pw;
      else abstain_w := abstain_w + pw; end if;
      continue;
    end if;
    cur := h.id; visited := array[cur]; hops := 0; ch := null;
    loop
      hops := hops + 1; exit when hops > 25;
      select * into del from public.meyvanguard_delegations d
        where d.hero_id = cur and d.revoked_at is null
          and d.topic in (iss.topic, 'general')
        order by (d.topic = iss.topic) desc limit 1;
      if del is null or del.mode = 'self' then exit; end if;
      if del.mode = 'ai' then
        select pp.choice into ch from public.meyvanguard_proxy_positions pp
          where pp.proxy_slug = del.ai_proxy and pp.issue_id = p_issue_id;
        exit;
      end if;
      cur := del.delegate_hero_id;
      if cur = any (visited) then ch := null; exit; end if;
      visited := visited || cur;
      select v.choice into ch from public.meyvanguard_votes v
        where v.hero_id = cur and v.issue_id = p_issue_id;
      exit when ch is not null;
    end loop;
    if ch is not null then
      participants := participants + 1; delegated_w := delegated_w + pw;
      if ch = 'for' then for_w := for_w + pw;
      elsif ch = 'against' then against_w := against_w + pw;
      else abstain_w := abstain_w + pw; end if;
    end if;
  end loop;
  turnout_w := for_w + against_w + abstain_w;
  return next;
  return;
end $$;
comment on function public.meyvanguard_issue_tally(uuid) is
  'Live tally incl. delegated weight — direct votes override; else follow the delegation chain to a vote (or AI proxy position).';
revoke execute on function public.meyvanguard_weight(uuid, text) from public;
revoke execute on function public.meyvanguard_issue_tally(uuid) from public;
grant execute on function public.meyvanguard_weight(uuid, text) to authenticated;
grant execute on function public.meyvanguard_issue_tally(uuid) to authenticated;
