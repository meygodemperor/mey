-- ============================================================================
-- Migration: meyawakening_wallpaper_board_day_qualify
-- Purpose:   Fix ambiguous `day` reference in mey_wallpaper_board (the
--            select-list columns collided with the function argument).
-- ============================================================================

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
            from public.meyawakening_transcend as mt
           where mt.user_id = uid
             and mt.day = mey_wallpaper_board.day
        ) t
    ),
    '[]'::jsonb
  );
end
$$;
