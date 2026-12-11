-- ============================================================================
-- Migration: meyvanguard_council_tally_access
-- Purpose:   Tally access for public board reads — the tally function
--            becomes SECURITY DEFINER (search_path pinned) so anon
--            landing viewers get the same delegated-weight totals as
--            signed-in heroes; delegations themselves stay private
--            (only aggregates leave the function).
-- ============================================================================

create or replace function public.meyvanguard_issue_tally(p_issue_id uuid)
returns table (for_w integer, against_w integer, abstain_w integer,
               participants integer, turnout_w integer, delegated_w integer, direct_count integer)
language plpgsql stable security definer set search_path = '' as $$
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
revoke execute on function public.meyvanguard_issue_tally(uuid) from public;
grant execute on function public.meyvanguard_issue_tally(uuid) to anon, authenticated;
