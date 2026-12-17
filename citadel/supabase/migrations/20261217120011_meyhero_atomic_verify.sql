-- MeyHero atomic verify: the pending->verified flip and the single
-- ledger mint land in ONE transaction (this function), so a failure
-- between them can never leave a verified deed unminted with no retry.
-- The route handler computes points (path boost lives in lib/rank.ts)
-- and passes them in; quorum, status and mint-once are re-checked here
-- under a row lock, which serialises concurrent quorum crossings.
-- Idempotent: replaying at/after quorum returns verified with
-- minted=0, and a legacy verified-but-unminted deed is repaired (mint
-- only) on replay. The mint-once partial unique index
-- (meyhero_ledger_mint_once_idx) remains the backstop.
-- Callable by the service role only (route handlers via svc()).

create or replace function public.meyhero_verify_deed(
  p_deed_id uuid,
  p_points int,
  p_note text
)
returns table (verified boolean, minted int, deed_status text)
language plpgsql security definer set search_path = ''
as $$
declare
  d record;
  n int;
  already_minted boolean;
  minted_now int := 0;
begin
  verified := false;
  minted := 0;
  deed_status := '';

  select * into d from public.meyhero_deeds where id = p_deed_id for update;
  if not found then
    return next;
    return;
  end if;
  deed_status := d.status;

  -- Settled deeds never re-open; only pending can cross, verified can
  -- only be repaired (mint missing) below.
  if d.status not in ('pending', 'verified') then
    return next;
    return;
  end if;

  select count(*) into n from public.meyhero_attestations where deed_id = p_deed_id;
  if n < d.quorum then
    verified := d.status = 'verified';
    return next;
    return;
  end if;

  select exists (
    select 1 from public.meyhero_ledger
    where deed_id = p_deed_id and kind = 'mint'
  ) into already_minted;

  if already_minted then
    -- Replay after a successful crossing: flip only if a legacy row
    -- somehow holds a mint while still pending; never mint twice.
    if d.status = 'pending' then
      update public.meyhero_deeds
        set status = 'verified', verified_at = coalesce(verified_at, now())
        where id = p_deed_id;
    end if;
    verified := true;
    deed_status := 'verified';
    return next;
    return;
  end if;

  -- No mint yet and quorum met: flip + mint atomically. A bad points
  -- value refuses the whole crossing (deed stays pending, retryable).
  if p_points is null or p_points < 1 then
    verified := d.status = 'verified';
    return next;
    return;
  end if;

  if d.status = 'pending' then
    update public.meyhero_deeds
      set status = 'verified', verified_at = now()
      where id = p_deed_id;
  end if;

  begin
    insert into public.meyhero_ledger (hero_id, deed_id, kind, points, note)
    values (d.author_id, p_deed_id, 'mint', p_points, coalesce(p_note, ''));
    minted_now := p_points;
  exception when unique_violation then
    -- Mint-once index: a concurrent crossing minted first. The flip
    -- above still commits, correctly verified AND minted.
    minted_now := 0;
  end;

  verified := true;
  minted := minted_now;
  deed_status := 'verified';
  return next;
  return;
end $$;

revoke execute on function public.meyhero_verify_deed(uuid, int, text) from public, anon, authenticated;
grant execute on function public.meyhero_verify_deed(uuid, int, text) to service_role;
