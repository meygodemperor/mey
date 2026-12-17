-- MeyFoundry RLS + storage. Catalogue (materials, lots, items) is
-- public-read so the front door and catalogue work signed-out;
-- orders, ledger and loadouts are seat data (authenticated read).
-- Writes: profiles own-row; items/materials authenticated (route
-- handlers enforce roles); orders/lines/ledger have NO direct write
-- policies for authenticated — only the definer RPCs (08/09) mutate
-- them, so the status machine + ledger stay atomic by construction.

alter table public.meyfoundry_profiles enable row level security;
alter table public.meyfoundry_materials enable row level security;
alter table public.meyfoundry_lots enable row level security;
alter table public.meyfoundry_items enable row level security;
alter table public.meyfoundry_orders enable row level security;
alter table public.meyfoundry_order_lines enable row level security;
alter table public.meyfoundry_ledger enable row level security;
alter table public.meyfoundry_loadouts enable row level security;
alter table public.meyfoundry_loadout_items enable row level security;

create or replace function public.meyfoundry_my_profile_id()
returns uuid language sql stable set search_path = '' as $$
  select id from public.meyfoundry_profiles where user_id = auth.uid() limit 1
$$;

create policy meyfoundry_profiles_read on public.meyfoundry_profiles
  for select to anon, authenticated using (true);
create policy meyfoundry_profiles_insert_own on public.meyfoundry_profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy meyfoundry_profiles_update_own on public.meyfoundry_profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy meyfoundry_materials_read on public.meyfoundry_materials
  for select to anon, authenticated using (true);
create policy meyfoundry_materials_write_auth on public.meyfoundry_materials
  for insert to authenticated with check (true);
create policy meyfoundry_materials_update_auth on public.meyfoundry_materials
  for update to authenticated using (true) with check (true);

create policy meyfoundry_lots_read on public.meyfoundry_lots
  for select to anon, authenticated using (true);

create policy meyfoundry_items_read on public.meyfoundry_items
  for select to anon, authenticated using (true);
create policy meyfoundry_items_insert_auth on public.meyfoundry_items
  for insert to authenticated
  with check (created_by = public.meyfoundry_my_profile_id());
create policy meyfoundry_items_update_own on public.meyfoundry_items
  for update to authenticated
  using (created_by = public.meyfoundry_my_profile_id())
  with check (created_by = public.meyfoundry_my_profile_id());

create policy meyfoundry_orders_read_auth on public.meyfoundry_orders
  for select to authenticated using (true);
create policy meyfoundry_lines_read_auth on public.meyfoundry_order_lines
  for select to authenticated using (true);
create policy meyfoundry_ledger_read_auth on public.meyfoundry_ledger
  for select to authenticated using (true);

create policy meyfoundry_loadouts_read_auth on public.meyfoundry_loadouts
  for select to authenticated using (true);
create policy meyfoundry_loadouts_write_own on public.meyfoundry_loadouts
  for insert to authenticated
  with check (created_by = public.meyfoundry_my_profile_id());
create policy meyfoundry_loadouts_delete_own on public.meyfoundry_loadouts
  for delete to authenticated
  using (created_by = public.meyfoundry_my_profile_id());
create policy meyfoundry_loadout_items_read_auth on public.meyfoundry_loadout_items
  for select to authenticated using (true);
create policy meyfoundry_loadout_items_write_auth on public.meyfoundry_loadout_items
  for insert to authenticated
  with check (assigned_by = public.meyfoundry_my_profile_id());
create policy meyfoundry_loadout_items_delete_auth on public.meyfoundry_loadout_items
  for delete to authenticated using (true);

insert into storage.buckets (id, name, public)
values ('meyfoundry-uploads', 'meyfoundry-uploads', true)
on conflict (id) do nothing;

create policy meyfoundry_uploads_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'meyfoundry-uploads');
create policy meyfoundry_uploads_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'meyfoundry-uploads');
create policy meyfoundry_uploads_update on storage.objects
  for update to authenticated using (bucket_id = 'meyfoundry-uploads');

do $$
begin
  alter publication supabase_realtime
    add table public.meyfoundry_orders,
            public.meyfoundry_ledger,
            public.meyfoundry_loadout_items;
exception when duplicate_object then null;
end $$;
