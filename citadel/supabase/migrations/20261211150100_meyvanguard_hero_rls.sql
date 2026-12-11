-- ============================================================================
-- Migration: meyvanguard_hero_rls
-- Purpose:   RLS + grants for the hero-core tables, notification table,
--            own-profile write policy (fixes first-action hero insert),
--            avatar bucket with owner-folder storage policies.
-- Notes:     Public read for ledger content; writes via route handlers
--            with own-owner policies. Notifications: read own only,
--            insert via service-role client inside routes only.
-- ============================================================================

do $$
declare t text;
  pub text[] := array['meyvanguard_actions','meyvanguard_action_endorsements',
    'meyvanguard_points_ledger','meyvanguard_badges','meyvanguard_hero_badges',
    'meyvanguard_rank_config','meyvanguard_offices'];
  own text[] := array['meyvanguard_actions','meyvanguard_action_endorsements',
    'meyvanguard_hero_badges','meyvanguard_offices'];
begin
  foreach t in array pub loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
  foreach t in array own loop
    execute format('grant insert, update, delete on table public.%I to authenticated', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (exists (select 1 from public.meyvanguard_heroes h where h.id = %I.hero_id and h.user_id = (select auth.uid())))',
      t || '_own_insert', t, t);
    execute format('create policy %I on public.%I for update to authenticated using (exists (select 1 from public.meyvanguard_heroes h where h.id = %I.hero_id and h.user_id = (select auth.uid()))) with check (exists (select 1 from public.meyvanguard_heroes h where h.id = %I.hero_id and h.user_id = (select auth.uid())))',
      t || '_own_update', t, t, t);
    execute format('create policy %I on public.%I for delete to authenticated using (exists (select 1 from public.meyvanguard_heroes h where h.id = %I.hero_id and h.user_id = (select auth.uid())))',
      t || '_own_delete', t, t);
  end loop;
end $$;
revoke update, delete on public.meyvanguard_action_endorsements from authenticated;
revoke insert, update, delete on public.meyvanguard_points_ledger from authenticated;
revoke insert, update, delete on public.meyvanguard_badges from authenticated;
revoke insert, update, delete on public.meyvanguard_rank_config from authenticated;
drop policy meyvanguard_action_endorsements_own_update on public.meyvanguard_action_endorsements;
drop policy meyvanguard_action_endorsements_own_delete on public.meyvanguard_action_endorsements;

-- Own-profile writes (editor + first-action profile creation).
grant insert, update on public.meyvanguard_heroes to authenticated;
create policy meyvanguard_heroes_own_insert on public.meyvanguard_heroes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy meyvanguard_heroes_own_update on public.meyvanguard_heroes
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.meyvanguard_notifications (
  id                uuid not null primary key default gen_random_uuid(),
  recipient_hero_id uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  actor_hero_id     uuid references public.meyvanguard_heroes (id) on delete set null,
  kind              text not null,
  subject           text not null check (length(subject) between 1 and 300),
  link              text not null default '',
  read_at           timestamptz,
  created_at        timestamptz not null default now()
);
comment on table public.meyvanguard_notifications is
  'Cross-hero notifications — written by routes (service client), read by recipient only, realtime.';
create index meyvanguard_notifications_recipient_idx
  on public.meyvanguard_notifications (recipient_hero_id, read_at, created_at desc);
alter table public.meyvanguard_notifications enable row level security;
revoke all on table public.meyvanguard_notifications from anon, authenticated;
grant select, update on table public.meyvanguard_notifications to authenticated;
create policy meyvanguard_notifications_own_read on public.meyvanguard_notifications
  for select to authenticated using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_notifications.recipient_hero_id and h.user_id = (select auth.uid())));
create policy meyvanguard_notifications_own_update on public.meyvanguard_notifications
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_notifications.recipient_hero_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_notifications.recipient_hero_id and h.user_id = (select auth.uid())));

insert into storage.buckets (id, name, public) values
  ('meyvanguard-avatars', 'meyvanguard-avatars', true),
  ('meyvanguard-report-photos', 'meyvanguard-report-photos', true),
  ('meyvanguard-certificates', 'meyvanguard-certificates', true)
on conflict (id) do nothing;
create policy meyvanguard_storage_public_read on storage.objects
  for select to public using (bucket_id in ('meyvanguard-avatars', 'meyvanguard-report-photos', 'meyvanguard-certificates'));
create policy meyvanguard_storage_owner_write on storage.objects
  for insert to authenticated with check (
    bucket_id in ('meyvanguard-avatars', 'meyvanguard-report-photos', 'meyvanguard-certificates')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy meyvanguard_storage_owner_update on storage.objects
  for update to authenticated using (
    bucket_id in ('meyvanguard-avatars', 'meyvanguard-report-photos', 'meyvanguard-certificates')
    and (storage.foldername(name))[1] = (select auth.uid())::text);

do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_notifications;
exception when duplicate_object then null; end $$;
