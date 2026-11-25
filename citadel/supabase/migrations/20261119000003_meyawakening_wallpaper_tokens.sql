-- ============================================================================
-- Migration: meyawakening_wallpaper_tokens
-- Purpose:   Long-lived wallpaper keys for the desktop wallpaper. Hidamari's
--            WebKit keeps cookies in memory, so every player restart (game
--            pause/resume, tray restart) wipes the Supabase session. A
--            wallpaper key lets /transcend?wallpaper=1&key=… load and toggle
--            the owner's board with no session at all, through SECURITY
--            DEFINER RPCs that never expose other users' rows.
--            The raw key lives only in the tray config; here only its
--            SHA-256 hex is stored.
-- ============================================================================

create table if not exists public.mey_wallpaper_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  label      text not null default 'wallpaper',
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

comment on table public.mey_wallpaper_tokens is
  'Wallpaper keys — bearer secrets (stored as SHA-256) for the sessionless desktop wallpaper.';

alter table public.mey_wallpaper_tokens enable row level security;

grant select, insert, update, delete on public.mey_wallpaper_tokens to authenticated;

create policy "mey_wallpaper_tokens: owner select"
  on public.mey_wallpaper_tokens for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "mey_wallpaper_tokens: owner insert"
  on public.mey_wallpaper_tokens for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "mey_wallpaper_tokens: owner update"
  on public.mey_wallpaper_tokens for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "mey_wallpaper_tokens: owner delete"
  on public.mey_wallpaper_tokens for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- RPC: resolve a wallpaper key to its owner's user id (null when unknown).
-- ----------------------------------------------------------------------------
create or replace function public.mey_wallpaper_user_id(token text)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select user_id
    from public.mey_wallpaper_tokens
   where token_hash = encode(extensions.digest(convert_to(token, 'UTF8'), 'sha256'), 'hex')
     and revoked_at is null
$$;

comment on function public.mey_wallpaper_user_id(text) is
  'Wallpaper key check — returns the owning user id, or null for unknown/revoked keys.';

-- ----------------------------------------------------------------------------
-- RPC: today's board rows for a wallpaper key (null when the key is bad,
-- empty array when the board is simply untouched).
-- ----------------------------------------------------------------------------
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
          select element || ':' || day as id, element, day, status, note, updated_at
            from public.meyawakening_transcend
           where user_id = uid
             and day = mey_wallpaper_board.day
        ) t
    ),
    '[]'::jsonb
  );
end
$$;

comment on function public.mey_wallpaper_board(text, text) is
  'Wallpaper board read — day rows for a valid key, null for a bad key.';

-- ----------------------------------------------------------------------------
-- RPC: flip one board cell for a wallpaper key.
-- ----------------------------------------------------------------------------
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
    (uid, element, day, status, coalesce(note, ''), now())
  on conflict (user_id, element, day)
  do update set status = excluded.status,
                note = excluded.note,
                updated_at = now();
  return '{"ok": true}'::jsonb;
end
$$;

comment on function public.mey_wallpaper_toggle(text, text, text, text, text) is
  'Wallpaper board write — upserts one cell for a valid key.';

grant execute on function public.mey_wallpaper_user_id(text) to anon, authenticated;
grant execute on function public.mey_wallpaper_board(text, text) to anon, authenticated;
grant execute on function public.mey_wallpaper_toggle(text, text, text, text, text) to anon, authenticated;
