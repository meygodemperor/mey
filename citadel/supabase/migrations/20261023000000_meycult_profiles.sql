-- ============================================================================
-- Migration: meycult_profiles
-- Project:   flyrydqrlpoulplblmwy (MeyCult's own Supabase project)
-- Purpose:   The Early Access landing registration backend. One profile row
--            per auth user, auto-created on signup, carrying the chosen cult
--            and the pending launch bonus (222 of that cult's coin + 2 packs).
-- Notes:     Self-contained — this project does not carry the meygod_* schema,
--            so it defines its own updated_at trigger. RLS is fail-closed;
--            the player owns their row. The bonus is a promise recorded here
--            and granted at the 23 Oct 2026 launch.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Shared updated_at trigger (local to MeyCult)
-- ----------------------------------------------------------------------------
create or replace function public.meycult_touch_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. meycult_profiles — identity + cult alignment + pending bonus
-- ----------------------------------------------------------------------------
create table if not exists public.meycult_profiles (
  user_id              uuid primary key references auth.users(id) on delete cascade,
  display_name         text,
  avatar_url           text,

  -- Which of the seven cults they start as (null until they choose).
  joined_cult          text,

  -- Pending launch bonus: 222 of the cult's coin + 2 booster packs.
  bonus_coin_amount    numeric(24, 6) not null default 222,
  bonus_packs          integer not null default 2,
  bonus_granted        boolean not null default false,
  bonus_granted_at     timestamptz,

  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

comment on table public.meycult_profiles is
  'MeyCult player card — one row per auth user. Records the chosen cult and the pending EA launch bonus.';

alter table public.meycult_profiles enable row level security;

revoke all on table public.meycult_profiles from anon, authenticated;
grant select, insert, update on table public.meycult_profiles to authenticated;

create policy "meycult_profiles: signed-in read"
  on public.meycult_profiles for select
  to authenticated
  using (true);

create policy "meycult_profiles: owner insert"
  on public.meycult_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meycult_profiles: owner update"
  on public.meycult_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger meycult_profiles_touch_updated_at
  before update on public.meycult_profiles
  for each row execute function public.meycult_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Auto-create a profile when a user signs up
-- ----------------------------------------------------------------------------
create or replace function public.meycult_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.meycult_profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists meycult_on_auth_user_created on auth.users;
create trigger meycult_on_auth_user_created
  after insert on auth.users
  for each row execute function public.meycult_handle_new_user();
