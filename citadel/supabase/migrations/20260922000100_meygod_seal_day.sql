-- ============================================================================
-- Migration: meygod_seal_day
-- Purpose:   Atomically seal a trial day: freeze the entry and append the
--            immutable score ledger row in one transaction. The score values
--            are computed by the app (the scoring law lives in TS) and passed
--            in here so history is frozen exactly as displayed.
-- ============================================================================

create or replace function public.meygod_seal_day(
  p_date             date,
  p_element_sum      integer,
  p_sky_rank         text,
  p_sky_multiplier   numeric,
  p_abyss_multiplier numeric,
  p_power            integer,
  p_power_rank       text
)
returns public.meygod_trial_seals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.meygod_trial_entries;
  v_seal  public.meygod_trial_seals;
begin
  select *
    into v_entry
    from public.meygod_trial_entries
   where user_id = auth.uid()
     and date = p_date
     for update;

  if not found then
    raise exception 'meygod: no trial entry for %', p_date
      using errcode = 'no_data_found';
  end if;

  if v_entry.sealed then
    raise exception 'meygod: trial entry for % is already sealed', p_date
      using errcode = 'check_violation';
  end if;

  update public.meygod_trial_entries
     set sealed = true,
         sealed_at = now()
   where id = v_entry.id;

  insert into public.meygod_trial_seals (
    user_id, entry_id, date, element_sum, sky_rank, sky_multiplier,
    abyss_multiplier, power, power_rank
  ) values (
    v_entry.user_id, v_entry.id, v_entry.date, p_element_sum, p_sky_rank,
    p_sky_multiplier, p_abyss_multiplier, p_power, p_power_rank
  )
  on conflict (user_id, date) do nothing
  returning * into v_seal;

  return v_seal;
end;
$$;

comment on function public.meygod_seal_day is
  'Seal a trial day and append its frozen score ledger row, atomically.';

revoke all on function public.meygod_seal_day(date, integer, text, numeric, numeric, integer, text) from anon, authenticated;
grant execute on function public.meygod_seal_day(date, integer, text, numeric, numeric, integer, text) to authenticated;
