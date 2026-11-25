-- ============================================================================
-- Migration: meyawakening_wallpaper_toggle_qualify
-- Purpose:   Fix ambiguous column references in mey_wallpaper_toggle (the
--            bare argument names collided with table columns).
-- ============================================================================

create or replace function public.mey_wallpaper_toggle(
  token text, element text, day text, status text, note text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  uid := public.mey_wallpaper_user_id(token);
  if uid is null then
    return '{"ok": false}'::jsonb;
  end if;
  if day is null or day !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    return '{"ok": false}'::jsonb;
  end if;
  if status is null or status not in ('off', 'done') then
    return '{"ok": false}'::jsonb;
  end if;
  if element is null or element = '' then
    return '{"ok": false}'::jsonb;
  end if;
  insert into public.meyawakening_transcend as t
    (user_id, element, day, status, note, updated_at)
  values
    (uid,
     mey_wallpaper_toggle.element,
     mey_wallpaper_toggle.day,
     mey_wallpaper_toggle.status,
     coalesce(mey_wallpaper_toggle.note, ''),
     now())
  on conflict on constraint meyawakening_transcend_pkey
  do update set status = excluded.status,
                note = excluded.note,
                updated_at = now();
  return '{"ok": true}'::jsonb;
end
$$;
