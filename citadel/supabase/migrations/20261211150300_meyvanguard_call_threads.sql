-- ============================================================================
-- Migration: meyvanguard_call_threads
-- Purpose:   Squad system completion — target size + creator/captain,
--            purpose/corps, archive on captain exit, and member-only
--            realtime squad threads. Open slots derive as
--            target_size - (signups + captain).
-- Notes:     Thread SELECT is member-only in RLS (signup row or
--            captain); the route also checks membership before insert.
-- ============================================================================

alter table public.meyvanguard_squads
  add column if not exists purpose text not null default '',
  add column if not exists corps text not null default '',
  add column if not exists target_size integer not null default 6 check (target_size between 1 and 99),
  add column if not exists creator_id uuid references public.meyvanguard_heroes (id) on delete set null,
  add column if not exists archived_at timestamptz;
comment on column public.meyvanguard_squads.creator_id is 'Creator-as-captain — captain leave transfers leadership or archives (confirm).';
update public.meyvanguard_squads s set creator_id = s.leader_id, purpose = s.looking_for
  where s.creator_id is null;

grant insert, update on public.meyvanguard_squads to authenticated;
create policy meyvanguard_squads_own_insert on public.meyvanguard_squads
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squads.creator_id and h.user_id = (select auth.uid())));
create policy meyvanguard_squads_captain_update on public.meyvanguard_squads
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squads.leader_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squads.leader_id and h.user_id = (select auth.uid())));

create table public.meyvanguard_squad_posts (
  id         uuid not null primary key default gen_random_uuid(),
  squad_id   uuid not null references public.meyvanguard_squads (id) on delete cascade,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  body       text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_squad_posts is
  'Member-only squad thread — realtime inserts; write route checks the signup row.';
create index meyvanguard_squad_posts_idx on public.meyvanguard_squad_posts (squad_id, created_at);

alter table public.meyvanguard_squad_posts enable row level security;
revoke all on table public.meyvanguard_squad_posts from anon, authenticated;
grant select, insert on table public.meyvanguard_squad_posts to authenticated;
create policy meyvanguard_squad_posts_member_read on public.meyvanguard_squad_posts
  for select to authenticated using (
    exists (select 1 from public.meyvanguard_squad_signups s where s.squad_id = meyvanguard_squad_posts.squad_id
      and exists (select 1 from public.meyvanguard_heroes h where h.id = s.hero_id and h.user_id = (select auth.uid())))
    or exists (select 1 from public.meyvanguard_squads q join public.meyvanguard_heroes h on h.id = q.leader_id
      where q.id = meyvanguard_squad_posts.squad_id and h.user_id = (select auth.uid())));
create policy meyvanguard_squad_posts_member_insert on public.meyvanguard_squad_posts
  for insert to authenticated with check (
    exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squad_posts.hero_id and h.user_id = (select auth.uid()))
    and (
      exists (select 1 from public.meyvanguard_squad_signups s where s.squad_id = meyvanguard_squad_posts.squad_id and s.hero_id = meyvanguard_squad_posts.hero_id)
      or exists (select 1 from public.meyvanguard_squads q where q.id = meyvanguard_squad_posts.squad_id and q.leader_id = meyvanguard_squad_posts.hero_id)));

do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_squad_posts;
exception when duplicate_object then null; end $$;
