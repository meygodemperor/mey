-- ============================================================================
-- Migration: meyavatar_rename
-- Purpose:   Rename the app MeyTranscendence to MeyAvatar. Tables,
--            constraints and policies move to the meyavatar_ prefix; data is
--            untouched. The wallpaper RPC bodies follow the board table
--            (their names and the mey_wallpaper_tokens table stay).
--            Realtime publication membership is OID-based and survives.
-- ============================================================================

alter table if exists public.meytranscendence_transcend rename to meyavatar_transcend;
alter table if exists public.meytranscendence_transcend_exercise rename to meyavatar_transcend_exercise;
alter table if exists public.meytranscendence_transcend_exercise_config rename to meyavatar_transcend_exercise_config;
alter table if exists public.meytranscendence_transcend_read rename to meyavatar_transcend_read;
alter table if exists public.meytranscendence_transcend_read_config rename to meyavatar_transcend_read_config;
alter table if exists public.meytranscendence_seat_state rename to meyavatar_seat_state;

alter table public.meyavatar_transcend rename constraint meytranscendence_transcend_pkey to meyavatar_transcend_pkey;
alter table public.meyavatar_transcend_exercise rename constraint meytranscendence_transcend_exercise_pkey to meyavatar_transcend_exercise_pkey;
alter table public.meyavatar_transcend_exercise_config rename constraint meytranscendence_transcend_exercise_config_pkey to meyavatar_transcend_exercise_config_pkey;
alter table public.meyavatar_transcend_read rename constraint meytranscendence_transcend_read_pkey to meyavatar_transcend_read_pkey;
alter table public.meyavatar_transcend_read_config rename constraint meytranscendence_transcend_read_config_pkey to meyavatar_transcend_read_config_pkey;
alter table public.meyavatar_seat_state rename constraint meytranscendence_seat_state_pkey to meyavatar_seat_state_pkey;

alter policy "meytranscendence_transcend: owner select" on public.meyavatar_transcend rename to "meyavatar_transcend: owner select";
alter policy "meytranscendence_transcend: owner insert" on public.meyavatar_transcend rename to "meyavatar_transcend: owner insert";
alter policy "meytranscendence_transcend: owner update" on public.meyavatar_transcend rename to "meyavatar_transcend: owner update";
alter policy "meytranscendence_transcend: owner delete" on public.meyavatar_transcend rename to "meyavatar_transcend: owner delete";
alter policy "meytranscendence_transcend_exercise: owner select" on public.meyavatar_transcend_exercise rename to "meyavatar_transcend_exercise: owner select";
alter policy "meytranscendence_transcend_exercise: owner insert" on public.meyavatar_transcend_exercise rename to "meyavatar_transcend_exercise: owner insert";
alter policy "meytranscendence_transcend_exercise: owner update" on public.meyavatar_transcend_exercise rename to "meyavatar_transcend_exercise: owner update";
alter policy "meytranscendence_transcend_exercise: owner delete" on public.meyavatar_transcend_exercise rename to "meyavatar_transcend_exercise: owner delete";
alter policy "meytranscendence_transcend_exercise_config: owner select" on public.meyavatar_transcend_exercise_config rename to "meyavatar_transcend_exercise_config: owner select";
alter policy "meytranscendence_transcend_exercise_config: owner insert" on public.meyavatar_transcend_exercise_config rename to "meyavatar_transcend_exercise_config: owner insert";
alter policy "meytranscendence_transcend_exercise_config: owner update" on public.meyavatar_transcend_exercise_config rename to "meyavatar_transcend_exercise_config: owner update";
alter policy "meytranscendence_transcend_exercise_config: owner delete" on public.meyavatar_transcend_exercise_config rename to "meyavatar_transcend_exercise_config: owner delete";
alter policy "meytranscendence_transcend_read: owner select" on public.meyavatar_transcend_read rename to "meyavatar_transcend_read: owner select";
alter policy "meytranscendence_transcend_read: owner insert" on public.meyavatar_transcend_read rename to "meyavatar_transcend_read: owner insert";
alter policy "meytranscendence_transcend_read: owner update" on public.meyavatar_transcend_read rename to "meyavatar_transcend_read: owner update";
alter policy "meytranscendence_transcend_read: owner delete" on public.meyavatar_transcend_read rename to "meyavatar_transcend_read: owner delete";
alter policy "meytranscendence_transcend_read_config: owner select" on public.meyavatar_transcend_read_config rename to "meyavatar_transcend_read_config: owner select";
alter policy "meytranscendence_transcend_read_config: owner insert" on public.meyavatar_transcend_read_config rename to "meyavatar_transcend_read_config: owner insert";
alter policy "meytranscendence_transcend_read_config: owner update" on public.meyavatar_transcend_read_config rename to "meyavatar_transcend_read_config: owner update";
alter policy "meytranscendence_transcend_read_config: owner delete" on public.meyavatar_transcend_read_config rename to "meyavatar_transcend_read_config: owner delete";
alter policy "meytranscendence_seat_state: owner select" on public.meyavatar_seat_state rename to "meyavatar_seat_state: owner select";
alter policy "meytranscendence_seat_state: owner insert" on public.meyavatar_seat_state rename to "meyavatar_seat_state: owner insert";
alter policy "meytranscendence_seat_state: owner update" on public.meyavatar_seat_state rename to "meyavatar_seat_state: owner update";
alter policy "meytranscendence_seat_state: owner delete" on public.meyavatar_seat_state rename to "meyavatar_seat_state: owner delete";

-- Wallpaper RPCs follow the renamed board table (names unchanged).
create or replace function public.mey_wallpaper_board(token text, day text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  uid := public.mey_wallpaper_user_id(token);
  if uid is null then
    return null;
  end if;
  if day is null or day !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    return '[]'::jsonb;
  end if;
  return coalesce(
    (
      select jsonb_agg(to_jsonb(t) order by t.element)
        from (
          select mt.element || ':' || mt.day as id,
                 mt.element as element,
                 mt.day as day,
                 mt.status as status,
                 mt.note as note,
                 mt.updated_at as updated_at
            from public.meyavatar_transcend as mt
           where mt.user_id = uid
             and mt.day = mey_wallpaper_board.day
        ) t
    ),
    '[]'::jsonb
  );
end
$$;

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
  insert into public.meyavatar_transcend as t
    (user_id, element, day, status, note, updated_at)
  values
    (uid,
     mey_wallpaper_toggle.element,
     mey_wallpaper_toggle.day,
     mey_wallpaper_toggle.status,
     coalesce(mey_wallpaper_toggle.note, ''),
     now())
  on conflict on constraint meyavatar_transcend_pkey
  do update set status = excluded.status,
                note = excluded.note,
                updated_at = now();
  return '{"ok": true}'::jsonb;
end
$$;
