-- MeyGod trials — hardening pass.
--
-- 1. The sealed-entry freeze guard only covered UPDATE, while RLS still
--    granted owners DELETE — a sealed day could be erased, orphaning its
--    immutable ledger row. Guard DELETE too.
-- 2. The freeze guard had a mutable search_path (Supabase advisor 0011).
-- 3. Every meygod function was EXECUTE-able by `anon` (advisor 0028). Trigger
--    functions never need a grant, and the seal RPC scopes to auth.uid().

-- 1 + 2. Lock the freeze guard's search_path.
create or replace function public.meygod_prevent_sealed_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.sealed then
    raise exception 'meygod: trial entry % is sealed and cannot be modified', old.id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- 1. Sealed days are append-only — they cannot be deleted either. Unsealed
--    days stay deletable so a hero can clear a mistaken day.
create or replace function public.meygod_prevent_sealed_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.sealed then
    raise exception 'meygod: trial entry % is sealed and cannot be deleted', old.id
      using errcode = 'check_violation';
  end if;
  return old;
end;
$$;

drop trigger if exists meygod_trial_entries_keep_sealed on public.meygod_trial_entries;
create trigger meygod_trial_entries_keep_sealed
  before delete on public.meygod_trial_entries
  for each row execute function public.meygod_prevent_sealed_delete();

-- 3. Trigger functions are invoked by the system, never over RPC.
revoke execute on function public.meygod_handle_new_user() from public, anon, authenticated;
revoke execute on function public.meygod_touch_updated_at() from public, anon, authenticated;
revoke execute on function public.meygod_prevent_sealed_update() from public, anon, authenticated;
revoke execute on function public.meygod_prevent_sealed_delete() from public, anon, authenticated;

-- 3. The seal RPC stays available to signed-in heroes only. It scopes the row
--    to auth.uid(), so an anonymous caller can never seal anyone's day.
revoke execute on function public.meygod_seal_day(
  date, integer, text, numeric, numeric, integer, text
) from public, anon;
grant execute on function public.meygod_seal_day(
  date, integer, text, numeric, numeric, integer, text
) to authenticated;
