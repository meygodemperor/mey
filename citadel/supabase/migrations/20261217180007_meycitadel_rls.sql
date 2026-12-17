-- meycitadel RLS: house info is public-read; guest rows are owner-scoped
-- (own profile or keeper). All mutations go through route handlers /
-- RPCs (service role), so no client write policies exist anywhere —
-- the ledger is append-only by construction (no update/delete grantee).
alter table public.meycitadel_profiles enable row level security;
alter table public.meycitadel_sanctuaries enable row level security;
alter table public.meycitadel_rooms enable row level security;
alter table public.meycitadel_bookings enable row level security;
alter table public.meycitadel_ledger_entries enable row level security;
alter table public.meycitadel_programmes enable row level security;
alter table public.meycitadel_programme_items enable row level security;
alter table public.meycitadel_enrolments enable row level security;
alter table public.meycitadel_practice_completions enable row level security;
alter table public.meycitadel_journal_entries enable row level security;
alter table public.meycitadel_announcements enable row level security;
alter table public.meycitadel_rota_shifts enable row level security;
alter table public.meycitadel_housekeeping_tasks enable row level security;

-- profiles: members read the house roll; only your own row updates.
create policy meycitadel_profiles_select on public.meycitadel_profiles
  for select to authenticated using (true);
create policy meycitadel_profiles_update_own on public.meycitadel_profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- house info: public read, writes via service role only.
do $$
declare tbl text;
begin
  for tbl in select unnest(array['meycitadel_sanctuaries','meycitadel_rooms',
    'meycitadel_programmes','meycitadel_programme_items','meycitadel_announcements'])
  loop
    execute format('create policy %I_public_read on public.%I for select to anon, authenticated using (true)', tbl, tbl);
  end loop;
end $$;

-- bookings + ledger: own rows, or any row for a keeper.
create policy meycitadel_bookings_select_own on public.meycitadel_bookings
  for select to authenticated
  using (profile_id = public.meycitadel_my_profile_id() or public.meycitadel_is_keeper());
create policy meycitadel_ledger_select_own on public.meycitadel_ledger_entries
  for select to authenticated
  using (profile_id = public.meycitadel_my_profile_id() or public.meycitadel_is_keeper());

-- enrolments: own or keeper.
create policy meycitadel_enrolments_select_own on public.meycitadel_enrolments
  for select to authenticated
  using (profile_id = public.meycitadel_my_profile_id() or public.meycitadel_is_keeper());

-- completions: reads follow their enrolment's owner (or keeper).
create policy meycitadel_completions_select_own on public.meycitadel_practice_completions
  for select to authenticated
  using (
    public.meycitadel_is_keeper()
    or exists (select 1 from public.meycitadel_enrolments e
               where e.id = enrolment_id
                 and e.profile_id = public.meycitadel_my_profile_id())
  );

-- journal: strictly own rows (keeper reads the house board, not diaries).
create policy meycitadel_journal_select_own on public.meycitadel_journal_entries
  for select to authenticated
  using (profile_id = public.meycitadel_my_profile_id());

-- rota + tasks: the house board is member-visible.
create policy meycitadel_rota_select_members on public.meycitadel_rota_shifts
  for select to authenticated using (true);
create policy meycitadel_tasks_select_members on public.meycitadel_housekeeping_tasks
  for select to authenticated using (true);
