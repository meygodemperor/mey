-- meyparadise devices + user-logged readings.
-- FK order: homes/rooms <- devices <- readings <- profiles (recorder).
-- A reading is a value the owner typed in and labelled user-logged;
-- there are no live sensors in MeyParadise, by design.

create table if not exists public.meyparadise_devices (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  room_id uuid references public.meyparadise_rooms (id) on delete set null,
  name text not null,
  kind text not null default 'other'
    check (kind in ('sensor', 'light', 'lock', 'climate', 'power', 'security', 'other')),
  unit text not null default '',
  state text not null default '' check (length(state) <= 80),
  state_note text not null default '' check (length(state_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (home_id, name)
);
comment on table public.meyparadise_devices is
  'Devices registry: name, room, kind, and the state the owner sets/logs (on/off/locked/armed…). No telemetry feed exists.';
create index if not exists meyparadise_devices_home_idx
  on public.meyparadise_devices (home_id, room_id);

create table if not exists public.meyparadise_readings (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  device_id uuid not null references public.meyparadise_devices (id) on delete cascade,
  value numeric not null,
  note text not null default '' check (length(note) <= 300),
  source text not null default 'user-logged' check (source = 'user-logged'),
  client_op_id uuid unique,
  recorded_by uuid references public.meyparadise_profiles (id) on delete set null,
  recorded_at timestamptz not null default now()
);
comment on table public.meyparadise_readings is
  'User-logged readings only (source is pinned to user-logged). client_op_id makes offline outbox retries idempotent.';
create index if not exists meyparadise_readings_device_idx
  on public.meyparadise_readings (device_id, recorded_at desc);
create index if not exists meyparadise_readings_home_idx
  on public.meyparadise_readings (home_id, recorded_at desc);
