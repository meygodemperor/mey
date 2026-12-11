-- MeyHeroix RLS + storage. Reads of the public comic are open (anon +
-- authenticated): profiles, deeds, ledger (every Impact Score on a Hero
-- Card must be auditable), challenges, badges. Writes go through route
-- handlers with the signed-in server client; policies here are the second
-- wall: own-row writes for progress/profile, authenticated inserts for
-- reactions/notifications (route handlers own the integrity logic and the
-- UNIQUE constraints own idempotency), ledger insert-only for authenticated
-- (append-only: no update/delete policies exist for anyone but service).

alter table public.meyheroix_profiles enable row level security;
alter table public.meyheroix_badges enable row level security;
alter table public.meyheroix_hero_badges enable row level security;
alter table public.meyheroix_deeds enable row level security;
alter table public.meyheroix_deed_reactions enable row level security;
alter table public.meyheroix_challenges enable row level security;
alter table public.meyheroix_objectives enable row level security;
alter table public.meyheroix_challenge_progress enable row level security;
alter table public.meyheroix_objective_progress enable row level security;
alter table public.meyheroix_impact_ledger enable row level security;
alter table public.meyheroix_notifications enable row level security;

-- helper: the signed-in hero profile id (null when signed out / no profile)
create or replace function public.meyheroix_my_hero_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select id from public.meyheroix_profiles where user_id = auth.uid() limit 1
$$;

-- public reads ------------------------------------------------------------
create policy meyheroix_profiles_read on public.meyheroix_profiles
  for select to anon, authenticated using (true);
create policy meyheroix_badges_read on public.meyheroix_badges
  for select to anon, authenticated using (true);
create policy meyheroix_hero_badges_read on public.meyheroix_hero_badges
  for select to anon, authenticated using (true);
create policy meyheroix_deeds_read on public.meyheroix_deeds
  for select to anon, authenticated using (true);
create policy meyheroix_reactions_read on public.meyheroix_deed_reactions
  for select to anon, authenticated using (true);
create policy meyheroix_challenges_read on public.meyheroix_challenges
  for select to anon, authenticated using (true);
create policy meyheroix_objectives_read on public.meyheroix_objectives
  for select to anon, authenticated using (true);
create policy meyheroix_ledger_read on public.meyheroix_impact_ledger
  for select to anon, authenticated using (true);

-- own profile --------------------------------------------------------------
create policy meyheroix_profiles_insert_own on public.meyheroix_profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy meyheroix_profiles_update_own on public.meyheroix_profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- deeds: heroes log their own deeds ---------------------------------------
create policy meyheroix_deeds_insert_own on public.meyheroix_deeds
  for insert to authenticated
  with check (hero_id = public.meyheroix_my_hero_id());

-- reactions: act as yourself only ------------------------------------------
create policy meyheroix_reactions_insert_own on public.meyheroix_deed_reactions
  for insert to authenticated
  with check (actor_id = public.meyheroix_my_hero_id());
create policy meyheroix_reactions_delete_own on public.meyheroix_deed_reactions
  for delete to authenticated
  using (actor_id = public.meyheroix_my_hero_id());

-- challenge progress: own rows ---------------------------------------------
create policy meyheroix_progress_read on public.meyheroix_challenge_progress
  for select to anon, authenticated using (true);
create policy meyheroix_progress_insert_own on public.meyheroix_challenge_progress
  for insert to authenticated
  with check (hero_id = public.meyheroix_my_hero_id());
create policy meyheroix_progress_update_own on public.meyheroix_challenge_progress
  for update to authenticated
  using (hero_id = public.meyheroix_my_hero_id())
  with check (hero_id = public.meyheroix_my_hero_id());

create policy meyheroix_objprogress_read on public.meyheroix_objective_progress
  for select to anon, authenticated using (true);
create policy meyheroix_objprogress_insert_own on public.meyheroix_objective_progress
  for insert to authenticated
  with check (hero_id = public.meyheroix_my_hero_id());
create policy meyheroix_objprogress_delete_own on public.meyheroix_objective_progress
  for delete to authenticated
  using (hero_id = public.meyheroix_my_hero_id());

-- ledger: append-only for signed-in mints (route handlers); no edits ------
create policy meyheroix_ledger_insert_auth on public.meyheroix_impact_ledger
  for insert to authenticated with check (true);

-- notifications: read/own-mark yours; route handlers insert for heroes ----
create policy meyheroix_notifications_read_own on public.meyheroix_notifications
  for select to authenticated
  using (hero_id = public.meyheroix_my_hero_id());
create policy meyheroix_notifications_insert_auth on public.meyheroix_notifications
  for insert to authenticated with check (true);
create policy meyheroix_notifications_update_own on public.meyheroix_notifications
  for update to authenticated
  using (hero_id = public.meyheroix_my_hero_id())
  with check (hero_id = public.meyheroix_my_hero_id());

-- storage: deed-photo bucket (public reads, signed-in uploads) ------------
insert into storage.buckets (id, name, public)
values ('meyheroix-deeds', 'meyheroix-deeds', true)
on conflict (id) do nothing;

create policy meyheroix_deeds_bucket_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'meyheroix-deeds');
create policy meyheroix_deeds_bucket_upload on storage.objects
  for insert to authenticated with check (bucket_id = 'meyheroix-deeds');
create policy meyheroix_deeds_bucket_update on storage.objects
  for update to authenticated using (bucket_id = 'meyheroix-deeds');
