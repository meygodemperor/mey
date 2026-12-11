-- ============================================================================
-- Migration: meyatlas_trips
-- Purpose:   MeyAtlas expedition planner — trips, their stops (real lat/lng
--            pins on a timeline) and the expenses logged against them.
--            All tables carry the meyatlas_ prefix so they never collide
--            with the other apps sharing this project.
-- Notes:     MeyAtlas is a public, no-login planner (like MeyEmber): the
--            publishable key reads and writes trip rows, so RLS is enabled
--            with permissive anon policies bounded by CHECK constraints.
--            Amounts are integer cents in the trip's own currency.
--            Cover photos live in the public `meyatlas-covers` bucket.
--            Seed trip: Cape Town down the Garden Route, dated relative
--            to now() so it always opens as an upcoming expedition.
-- ============================================================================

create table public.meyatlas_trips (
  id           uuid not null primary key default gen_random_uuid(),
  title        text not null,
  description  text not null default '',
  cover_url    text not null default '',
  currency     text not null default 'ZAR' check (char_length(currency) = 3),
  budget_cents integer not null default 0 check (budget_cents >= 0),
  starts_on    date,
  ends_on      date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
comment on table public.meyatlas_trips is
  'MeyAtlas trips — one expedition chart: title, cover, budget target, dates.';

create table public.meyatlas_stops (
  id           uuid not null primary key default gen_random_uuid(),
  trip_id      uuid not null references public.meyatlas_trips(id) on delete cascade,
  name         text not null,
  notes        text not null default '',
  lat          double precision not null check (lat between -90 and 90),
  lng          double precision not null check (lng between -180 and 180),
  country      text not null default '',
  country_code text not null default '' check (char_length(country_code) <= 2),
  arrive_on    date,
  nights       integer not null default 1 check (nights >= 0),
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
comment on table public.meyatlas_stops is
  'MeyAtlas stops — timed pins on a trip timeline, each with real lat/lng.';

create table public.meyatlas_expenses (
  id           uuid not null primary key default gen_random_uuid(),
  trip_id      uuid not null references public.meyatlas_trips(id) on delete cascade,
  stop_id      uuid references public.meyatlas_stops(id) on delete set null,
  label        text not null,
  category     text not null default 'Other',
  amount_cents integer not null check (amount_cents >= 0),
  spent_on     date,
  note         text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
comment on table public.meyatlas_expenses is
  'MeyAtlas expenses — money logged against a trip (and optionally a stop), integer cents.';

create or replace function public.meyatlas_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger meyatlas_trips_touch
  before update on public.meyatlas_trips
  for each row execute function public.meyatlas_touch_updated_at();

create trigger meyatlas_stops_touch
  before update on public.meyatlas_stops
  for each row execute function public.meyatlas_touch_updated_at();

create trigger meyatlas_expenses_touch
  before update on public.meyatlas_expenses
  for each row execute function public.meyatlas_touch_updated_at();

-- ----------------------------------------------------------------------------
-- RLS: public planner tables. Enable + scoped grants + permissive anon
-- policies; integrity lives in the CHECK constraints above.
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
  tables text[] := array['meyatlas_trips', 'meyatlas_stops', 'meyatlas_expenses'];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to anon, authenticated', t);
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (true)',
      t || '_public_read', t);
    execute format(
      'create policy %I on public.%I for insert to anon, authenticated with check (true)',
      t || '_public_insert', t);
    execute format(
      'create policy %I on public.%I for update to anon, authenticated using (true) with check (true)',
      t || '_public_update', t);
    execute format(
      'create policy %I on public.%I for delete to anon, authenticated using (true)',
      t || '_public_delete', t);
  end loop;
end $$;

create index meyatlas_stops_trip_idx on public.meyatlas_stops (trip_id, sort_order);
create index meyatlas_expenses_trip_idx on public.meyatlas_expenses (trip_id, spent_on);

-- ----------------------------------------------------------------------------
-- Realtime: trips + stops stream live into other open sessions.
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
  tables text[] := array['meyatlas_trips', 'meyatlas_stops', 'meyatlas_expenses'];
begin
  foreach t in array tables loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Cover photos: public bucket, anon upload allowed (public planner).
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('meyatlas-covers', 'meyatlas-covers', true)
on conflict (id) do nothing;

drop policy if exists meyatlas_covers_select on storage.objects;
create policy meyatlas_covers_select on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'meyatlas-covers');

drop policy if exists meyatlas_covers_insert on storage.objects;
create policy meyatlas_covers_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'meyatlas-covers');

drop policy if exists meyatlas_covers_update on storage.objects;
create policy meyatlas_covers_update on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'meyatlas-covers')
  with check (bucket_id = 'meyatlas-covers');

drop policy if exists meyatlas_covers_delete on storage.objects;
create policy meyatlas_covers_delete on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'meyatlas-covers');

-- ----------------------------------------------------------------------------
-- Seed — Cape Town down the Garden Route to Gqeberha. Dates relative to
-- now() so the chart always opens on an upcoming expedition. Real
-- coordinates for every stop.
-- ----------------------------------------------------------------------------
insert into public.meyatlas_trips (id, title, description, cover_url, currency, budget_cents, starts_on, ends_on) values
  ('a71a0000-0000-4000-8000-000000000001',
   'Garden Route — Cape Town to Gqeberha',
   'The classic slow roll down the south coast: winelands first, then the whale coast, the lagoons of Knysna and Plett, and the long straight into Gqeberha. One car, seven pins, eight nights on the road.',
   'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Knysna_%28ZA%29%2C_Knysna_River%2C_East_and_West_Head_--_2024_--_2456.jpg/1280px-Knysna_%28ZA%29%2C_Knysna_River%2C_East_and_West_Head_--_2024_--_2456.jpg',
   'ZAR', 2850000, current_date + 21, current_date + 29)
on conflict (id) do nothing;

insert into public.meyatlas_stops (id, trip_id, name, notes, lat, lng, country, country_code, arrive_on, nights, sort_order) values
  ('a71a0000-0000-4000-8000-000000000011', 'a71a0000-0000-4000-8000-000000000001', 'Cape Town', 'Start under the mountain. Pick the car up in the city bowl, stock the boot, and take the last harbour light before the Winelands road.', -33.9249, 18.4241, 'South Africa', 'ZA', current_date + 21, 1, 1),
  ('a71a0000-0000-4000-8000-000000000012', 'a71a0000-0000-4000-8000-000000000001', 'Stellenbosch', 'Oak-lined streets and a long lunch. One night among the vineyards before the coast road east.', -33.9325, 18.8602, 'South Africa', 'ZA', current_date + 22, 1, 2),
  ('a71a0000-0000-4000-8000-000000000013', 'a71a0000-0000-4000-8000-000000000001', 'Hermanus', 'Whale coast. Walk the cliff path at Walker Bay and mind the wind — it sets the day''s plan here.', -34.4187, 19.2345, 'South Africa', 'ZA', current_date + 23, 1, 3),
  ('a71a0000-0000-4000-8000-000000000014', 'a71a0000-0000-4000-8000-000000000001', 'Mossel Bay', 'The halfway harbour. Something of everything here: dias museum, the point, and the first real Garden Route lagoons.', -34.1810, 22.1110, 'South Africa', 'ZA', current_date + 24, 1, 4),
  ('a71a0000-0000-4000-8000-000000000015', 'a71a0000-0000-4000-8000-000000000001', 'Knysna', 'Two nights on the lagoon. The Heads at golden hour, forest walks inland, oysters within reason.', -34.0357, 23.0485, 'South Africa', 'ZA', current_date + 25, 2, 5),
  ('a71a0000-0000-4000-8000-000000000016', 'a71a0000-0000-4000-8000-000000000001', 'Plettenberg Bay', 'The quieter lagoon town. Beach morning, then the long N2 east with the Tsitsikamma in the mirror.', -34.0574, 23.3733, 'South Africa', 'ZA', current_date + 27, 1, 6),
  ('a71a0000-0000-4000-8000-000000000017', 'a71a0000-0000-4000-8000-000000000001', 'Gqeberha', 'Landfall. The road straightens, the wind drops, and the trip closes where the coast turns fully east.', -33.9608, 25.6022, 'South Africa', 'ZA', current_date + 28, 1, 7)
on conflict (id) do nothing;

insert into public.meyatlas_expenses (id, trip_id, stop_id, label, category, amount_cents, spent_on, note) values
  ('a71a0000-0000-4000-8000-000000000021', 'a71a0000-0000-4000-8000-000000000001', 'a71a0000-0000-4000-8000-000000000011', 'Car hire — Cape Town pickup, 9 days', 'Transport', 640000, current_date + 21, 'Compact class, unlimited kilometres for the N2.'),
  ('a71a0000-0000-4000-8000-000000000022', 'a71a0000-0000-4000-8000-000000000001', 'a71a0000-0000-4000-8000-000000000012', 'Stellenbosch guesthouse, one night', 'Stay', 145000, current_date + 22, 'Breakfast included; vineyard walk at dawn.'),
  ('a71a0000-0000-4000-8000-000000000023', 'a71a0000-0000-4000-8000-000000000001', 'a71a0000-0000-4000-8000-000000000015', 'Knysna lagoon cottage, two nights', 'Stay', 310000, current_date + 25, 'Deck over the water, wood stove for the misty evenings.'),
  ('a71a0000-0000-4000-8000-000000000024', 'a71a0000-0000-4000-8000-000000000001', null, 'Fuel float for the whole route', 'Transport', 220000, current_date + 21, 'Roughly 1,200 km of N2 and detours.'),
  ('a71a0000-0000-4000-8000-000000000025', 'a71a0000-0000-4000-8000-000000000001', 'a71a0000-0000-4000-8000-000000000011', 'Provisioning — harbour market + boot stock', 'Food', 85000, current_date + 21, 'Tea, fruit, biltong and too many rusks.')
on conflict (id) do nothing;
