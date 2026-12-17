-- MeyAgency RLS + realtime. Public reads (HQ board, worlds, market odds
-- must work signed-out); mutations go through route handlers with the
-- service client, policies are the second wall: own-row writes only,
-- ledger has NO authenticated write pathway at all (append-only; the
-- service client moves points), stakes insert own+escrowed only.

alter table public.meyagency_profiles enable row level security;
alter table public.meyagency_seasons enable row level security;
alter table public.meyagency_worlds enable row level security;
alter table public.meyagency_quests enable row level security;
alter table public.meyagency_objectives enable row level security;
alter table public.meyagency_signings enable row level security;
alter table public.meyagency_crews enable row level security;
alter table public.meyagency_crew_members enable row level security;
alter table public.meyagency_acceptances enable row level security;
alter table public.meyagency_objective_checks enable row level security;
alter table public.meyagency_attestations enable row level security;
alter table public.meyagency_stakes enable row level security;
alter table public.meyagency_settlements enable row level security;
alter table public.meyagency_ledger enable row level security;

create or replace function public.meyagency_my_profile_id()
returns uuid language sql stable set search_path = '' as $$
  select id from public.meyagency_profiles where user_id = auth.uid() limit 1
$$;

create policy meyagency_profiles_read on public.meyagency_profiles
  for select to anon, authenticated using (true);
create policy meyagency_profiles_insert_own on public.meyagency_profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy meyagency_profiles_update_own on public.meyagency_profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy meyagency_seasons_read on public.meyagency_seasons
  for select to anon, authenticated using (true);

create policy meyagency_worlds_read on public.meyagency_worlds
  for select to anon, authenticated using (true);
create policy meyagency_worlds_insert_own on public.meyagency_worlds
  for insert to authenticated
  with check (owner_id = public.meyagency_my_profile_id());
create policy meyagency_worlds_update_own on public.meyagency_worlds
  for update to authenticated
  using (owner_id = public.meyagency_my_profile_id())
  with check (owner_id = public.meyagency_my_profile_id());

create policy meyagency_quests_read on public.meyagency_quests
  for select to anon, authenticated using (true);
create policy meyagency_quests_insert_own on public.meyagency_quests
  for insert to authenticated
  with check (owner_id = public.meyagency_my_profile_id());

create policy meyagency_objectives_read on public.meyagency_objectives
  for select to anon, authenticated using (true);

create policy meyagency_signings_read on public.meyagency_signings
  for select to anon, authenticated using (true);
create policy meyagency_signings_insert_own on public.meyagency_signings
  for insert to authenticated
  with check (agency_id = public.meyagency_my_profile_id());

create policy meyagency_crews_read on public.meyagency_crews
  for select to anon, authenticated using (true);
create policy meyagency_crews_insert_own on public.meyagency_crews
  for insert to authenticated
  with check (captain_id = public.meyagency_my_profile_id());

create policy meyagency_crew_members_read on public.meyagency_crew_members
  for select to anon, authenticated using (true);
create policy meyagency_crew_members_insert_own on public.meyagency_crew_members
  for insert to authenticated
  with check (profile_id = public.meyagency_my_profile_id());

create policy meyagency_acceptances_read on public.meyagency_acceptances
  for select to anon, authenticated using (true);
create policy meyagency_acceptances_insert_own on public.meyagency_acceptances
  for insert to authenticated
  with check (hero_id = public.meyagency_my_profile_id());

create policy meyagency_checks_read on public.meyagency_objective_checks
  for select to anon, authenticated using (true);

create policy meyagency_attestations_read on public.meyagency_attestations
  for select to anon, authenticated using (true);

create policy meyagency_stakes_read on public.meyagency_stakes
  for select to anon, authenticated using (true);
create policy meyagency_stakes_insert_own on public.meyagency_stakes
  for insert to authenticated
  with check (
    profile_id = public.meyagency_my_profile_id() and status = 'escrowed'
  );

create policy meyagency_settlements_read on public.meyagency_settlements
  for select to anon, authenticated using (true);

-- Ledger: readable by everyone (statements + derived leaderboards),
-- writable by NOBODY through anon/authenticated — service role only.
create policy meyagency_ledger_read on public.meyagency_ledger
  for select to anon, authenticated using (true);

do $$
begin
  alter publication supabase_realtime
    add table public.meyagency_quests,
            public.meyagency_stakes,
            public.meyagency_acceptances,
            public.meyagency_attestations;
exception when duplicate_object then null;
end $$;
