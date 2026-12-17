-- MeyHero RLS + storage. Public reads (the landing feed/board must work
-- signed-out): profiles, deeds, attestations, ledger, campaigns, squads.
-- Mutations go through route handlers; policies are the second wall:
-- own-row writes only, ledger insert has NO authenticated pathway at all
-- (service client mints at quorum — append-only for everyone else).

alter table public.meyhero_profiles enable row level security;
alter table public.meyhero_deeds enable row level security;
alter table public.meyhero_attestations enable row level security;
alter table public.meyhero_ledger enable row level security;
alter table public.meyhero_campaigns enable row level security;
alter table public.meyhero_applications enable row level security;
alter table public.meyhero_squads enable row level security;
alter table public.meyhero_squad_signups enable row level security;
alter table public.meyhero_notifications enable row level security;

create or replace function public.meyhero_my_hero_id()
returns uuid language sql stable set search_path = '' as $$
  select id from public.meyhero_profiles where user_id = auth.uid() limit 1
$$;

create policy meyhero_profiles_read on public.meyhero_profiles
  for select to anon, authenticated using (true);
create policy meyhero_profiles_insert_own on public.meyhero_profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy meyhero_profiles_update_own on public.meyhero_profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy meyhero_deeds_read on public.meyhero_deeds
  for select to anon, authenticated using (true);
create policy meyhero_deeds_insert_own on public.meyhero_deeds
  for insert to authenticated
  with check (author_id = public.meyhero_my_hero_id());
create policy meyhero_deeds_update_own on public.meyhero_deeds
  for update to authenticated
  using (author_id = public.meyhero_my_hero_id())
  with check (author_id = public.meyhero_my_hero_id());

create policy meyhero_attestations_read on public.meyhero_attestations
  for select to anon, authenticated using (true);
create policy meyhero_attestations_insert_own on public.meyhero_attestations
  for insert to authenticated
  with check (hero_id = public.meyhero_my_hero_id());

create policy meyhero_ledger_read on public.meyhero_ledger
  for select to anon, authenticated using (true);

create policy meyhero_campaigns_read on public.meyhero_campaigns
  for select to anon, authenticated using (true);

-- applications: anyone may APPLY (pending only, hero_id stamped by the
-- accept route); signed-in heroes read the funnel to run acceptances.
create policy meyhero_applications_insert_public on public.meyhero_applications
  for insert to anon, authenticated
  with check (status = 'pending' and hero_id is null);
create policy meyhero_applications_read_auth on public.meyhero_applications
  for select to authenticated using (true);

create policy meyhero_squads_read on public.meyhero_squads
  for select to anon, authenticated using (true);
create policy meyhero_signups_read on public.meyhero_squad_signups
  for select to anon, authenticated using (true);
create policy meyhero_signups_insert_own on public.meyhero_squad_signups
  for insert to authenticated
  with check (hero_id = public.meyhero_my_hero_id());
create policy meyhero_signups_delete_own on public.meyhero_squad_signups
  for delete to authenticated
  using (hero_id = public.meyhero_my_hero_id());

create policy meyhero_notifications_read_own on public.meyhero_notifications
  for select to authenticated
  using (hero_id = public.meyhero_my_hero_id());
create policy meyhero_notifications_update_own on public.meyhero_notifications
  for update to authenticated
  using (hero_id = public.meyhero_my_hero_id())
  with check (hero_id = public.meyhero_my_hero_id());

insert into storage.buckets (id, name, public)
values ('meyhero-deeds', 'meyhero-deeds', true),
       ('meyhero-avatars', 'meyhero-avatars', true)
on conflict (id) do nothing;

create policy meyhero_deeds_bucket_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'meyhero-deeds');
create policy meyhero_deeds_bucket_upload on storage.objects
  for insert to authenticated with check (bucket_id = 'meyhero-deeds');
create policy meyhero_deeds_bucket_update on storage.objects
  for update to authenticated using (bucket_id = 'meyhero-deeds');
create policy meyhero_avatars_bucket_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'meyhero-avatars');
create policy meyhero_avatars_bucket_upload on storage.objects
  for insert to authenticated with check (bucket_id = 'meyhero-avatars');
create policy meyhero_avatars_bucket_update on storage.objects
  for update to authenticated using (bucket_id = 'meyhero-avatars');

do $$
begin
  alter publication supabase_realtime
    add table public.meyhero_deeds,
            public.meyhero_attestations,
            public.meyhero_notifications;
exception when duplicate_object then null;
end $$;
