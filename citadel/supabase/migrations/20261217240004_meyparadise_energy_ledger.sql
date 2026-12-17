-- meyparadise energy meter entries + manual ledger entries.
-- FK order: homes/devices <- meter_entries; homes/profiles <- ledger.
-- Daily energy cost is DERIVED (kwh x tariff snapshot), never stored:
-- the ledger page and the derivation check recompute it from these rows.

create table if not exists public.meyparadise_meter_entries (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  device_id uuid references public.meyparadise_devices (id) on delete set null,
  day date not null,
  kwh numeric not null check (kwh >= 0),
  tariff_cents_per_kwh int not null check (tariff_cents_per_kwh >= 0),
  note text not null default '' check (length(note) <= 300),
  recorded_by uuid references public.meyparadise_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (home_id, day)
);
comment on table public.meyparadise_meter_entries is
  'Manual meter reads: one row per home per day. Cost derives as round(kwh * tariff_cents_per_kwh) cents.';
create index if not exists meyparadise_meter_home_idx
  on public.meyparadise_meter_entries (home_id, day desc);

create table if not exists public.meyparadise_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references public.meyparadise_homes (id) on delete cascade,
  label text not null check (length(label) between 2 and 200),
  amount_cents int not null check (amount_cents >= 0),
  kind text not null default 'other'
    check (kind in ('energy', 'maintenance', 'subscription', 'supplies', 'other')),
  day date not null default current_date,
  note text not null default '' check (length(note) <= 300),
  created_by uuid references public.meyparadise_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.meyparadise_ledger_entries is
  'Manual running costs entered by the household. The ledger total = these rows + meter-derived energy costs.';
create index if not exists meyparadise_ledger_home_idx
  on public.meyparadise_ledger_entries (home_id, day desc);
