-- meycitadel bookings: room-night overlap exclusion in Postgres + the
-- append-only cost ledger + book_room RPC (booking + ledger row atomic).
-- FK order: profiles/sanctuaries/rooms (core) <- bookings <- ledger.
create table if not exists public.meycitadel_bookings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.meycitadel_profiles (id) on delete cascade,
  room_id uuid not null references public.meycitadel_rooms (id) on delete cascade,
  sanctuary_id uuid not null references public.meycitadel_sanctuaries (id) on delete cascade,
  check_in date not null,
  check_out date not null check (check_out > check_in),
  guests int not null default 1 check (guests > 0),
  status text not null default 'confirmed'
    check (status in ('requested', 'confirmed', 'checked_in', 'checked_out', 'cancelled')),
  total_cents int not null default 0 check (total_cents >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Two bookings can never hold one room-night: gist exclusion over the
-- half-open [check_in, check_out) range per room (cancelled rows exempt).
alter table public.meycitadel_bookings
  drop constraint if exists meycitadel_bookings_no_overlap;
alter table public.meycitadel_bookings
  add constraint meycitadel_bookings_no_overlap
  exclude using gist (
    room_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status <> 'cancelled');

create index if not exists meycitadel_bookings_profile_idx
  on public.meycitadel_bookings (profile_id, check_in);
create index if not exists meycitadel_bookings_status_idx
  on public.meycitadel_bookings (status, check_in);

create table if not exists public.meycitadel_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('stay', 'programme', 'donation', 'refund', 'adjustment')),
  amount_cents int not null,
  profile_id uuid references public.meycitadel_profiles (id) on delete set null,
  booking_id uuid references public.meycitadel_bookings (id) on delete set null,
  programme_id uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists meycitadel_ledger_profile_idx
  on public.meycitadel_ledger_entries (profile_id, created_at desc);

-- Book a room: writes the booking and its stay ledger row in ONE
-- transaction. An overlapping request raises 23P01 from the exclusion
-- constraint and the whole call rolls back — no partial booking.
create or replace function public.meycitadel_book_room(
  p_profile uuid, p_room uuid, p_check_in date, p_check_out date, p_guests int
) returns public.meycitadel_bookings
language plpgsql security definer set search_path = public as $$
declare
  v_room public.meycitadel_rooms;
  v_nights int;
  v_total int;
  v_booking public.meycitadel_bookings;
begin
  select * into v_room from public.meycitadel_rooms where id = p_room;
  if not found then raise exception 'room not found' using errcode = 'P0002'; end if;
  v_nights := p_check_out - p_check_in;
  if v_nights < 1 then raise exception 'check_out must be after check_in' using errcode = '22023'; end if;
  v_total := v_nights * v_room.nightly_rate_cents;
  insert into public.meycitadel_bookings
    (profile_id, room_id, sanctuary_id, check_in, check_out, guests, status, total_cents)
  values
    (p_profile, p_room, v_room.sanctuary_id, p_check_in, p_check_out,
     greatest(coalesce(p_guests, 1), 1), 'confirmed', v_total)
  returning * into v_booking;
  insert into public.meycitadel_ledger_entries (kind, amount_cents, profile_id, booking_id, note)
  values ('stay', v_total, p_profile, v_booking.id,
          v_nights || ' room night(s) — ' || v_room.name);
  return v_booking;
end $$;
