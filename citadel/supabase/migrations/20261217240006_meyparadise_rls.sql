-- meyparadise RLS: owner/household-scoped reads. Mutations go through
-- route handlers with the service role (identity stamped server-side),
-- so there are no client write policies anywhere. The Superium
-- directory (citadels + announcements) is readable by signed-in users.
alter table public.meyparadise_profiles enable row level security;
alter table public.meyparadise_homes enable row level security;
alter table public.meyparadise_home_members enable row level security;
alter table public.meyparadise_rooms enable row level security;
alter table public.meyparadise_devices enable row level security;
alter table public.meyparadise_readings enable row level security;
alter table public.meyparadise_routines enable row level security;
alter table public.meyparadise_routine_runs enable row level security;
alter table public.meyparadise_tasks enable row level security;
alter table public.meyparadise_meter_entries enable row level security;
alter table public.meyparadise_ledger_entries enable row level security;
alter table public.meyparadise_security_events enable row level security;
alter table public.meyparadise_citadels enable row level security;
alter table public.meyparadise_link_requests enable row level security;
alter table public.meyparadise_announcements enable row level security;

create or replace function public.meyparadise_my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.meyparadise_profiles where user_id = auth.uid() limit 1
$$;

create or replace function public.meyparadise_is_member(p_home_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.meyparadise_home_members m
    join public.meyparadise_profiles p on p.id = m.profile_id
    where m.home_id = p_home_id and p.user_id = auth.uid()
  )
$$;

-- profiles: signed-in users read the roll; only your own row updates.
create policy meyparadise_profiles_select on public.meyparadise_profiles
  for select to authenticated using (true);
create policy meyparadise_profiles_update_own on public.meyparadise_profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- home-scoped tables: reads for household members only.
create policy meyparadise_homes_select_member on public.meyparadise_homes
  for select to authenticated
  using (public.meyparadise_is_member(id));
create policy meyparadise_members_select_member on public.meyparadise_home_members
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_rooms_select_member on public.meyparadise_rooms
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_devices_select_member on public.meyparadise_devices
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_readings_select_member on public.meyparadise_readings
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_routines_select_member on public.meyparadise_routines
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_runs_select_member on public.meyparadise_routine_runs
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_tasks_select_member on public.meyparadise_tasks
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_meter_select_member on public.meyparadise_meter_entries
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_ledger_select_member on public.meyparadise_ledger_entries
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_security_select_member on public.meyparadise_security_events
  for select to authenticated
  using (public.meyparadise_is_member(home_id));
create policy meyparadise_links_select_member on public.meyparadise_link_requests
  for select to authenticated
  using (public.meyparadise_is_member(from_home_id));

-- Superium directory: signed-in reads for citadels + announcements.
create policy meyparadise_citadels_select_signed_in on public.meyparadise_citadels
  for select to authenticated using (true);
create policy meyparadise_announcements_select_signed_in on public.meyparadise_announcements
  for select to authenticated using (true);
