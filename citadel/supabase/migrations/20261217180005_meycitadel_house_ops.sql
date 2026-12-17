-- meycitadel house ops: staff rota + housekeeping dispatch driven by
-- booking state. transition_booking flips status, mints the turnover /
-- refresh task, and (on cancel) the refund ledger row — one transaction.
-- FK order: sanctuaries/profiles <- rota; bookings/rooms <- tasks.
create table if not exists public.meycitadel_rota_shifts (
  id uuid primary key default gen_random_uuid(),
  sanctuary_id uuid not null references public.meycitadel_sanctuaries (id) on delete cascade,
  profile_id uuid not null references public.meycitadel_profiles (id) on delete cascade,
  role text not null check (role in ('keeper', 'housekeeping', 'cook', 'guide')),
  shift_on date not null,
  starts_minutes int not null default 480,
  ends_minutes int not null default 960 check (ends_minutes > starts_minutes),
  notes text not null default ''
);

create index if not exists meycitadel_rota_sanctuary_idx
  on public.meycitadel_rota_shifts (sanctuary_id, shift_on);

create table if not exists public.meycitadel_housekeeping_tasks (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.meycitadel_bookings (id) on delete cascade,
  room_id uuid not null references public.meycitadel_rooms (id) on delete cascade,
  task_on date not null,
  kind text not null check (kind in ('turnover', 'refresh', 'deep')),
  status text not null default 'queued' check (status in ('queued', 'done')),
  assignee_id uuid references public.meycitadel_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists meycitadel_housekeeping_open_idx
  on public.meycitadel_housekeeping_tasks (status, task_on);

create or replace function public.meycitadel_transition_booking(
  p_booking uuid, p_status text, p_assignee uuid default null
) returns public.meycitadel_bookings
language plpgsql security definer set search_path = public as $$
declare
  v_booking public.meycitadel_bookings;
begin
  if p_status not in ('requested', 'confirmed', 'checked_in', 'checked_out', 'cancelled') then
    raise exception 'bad booking status %', p_status using errcode = '22023';
  end if;
  select * into v_booking from public.meycitadel_bookings where id = p_booking for update;
  if not found then raise exception 'booking not found' using errcode = 'P0002'; end if;
  if v_booking.status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'a cancelled booking stays cancelled' using errcode = '22023';
  end if;
  update public.meycitadel_bookings
    set status = p_status, updated_at = now()
  where id = p_booking returning * into v_booking;
  if p_status = 'checked_out' then
    insert into public.meycitadel_housekeeping_tasks (booking_id, room_id, task_on, kind, assignee_id)
    values (p_booking, v_booking.room_id, v_booking.check_out, 'turnover', p_assignee);
  elsif p_status = 'checked_in' then
    insert into public.meycitadel_housekeeping_tasks (booking_id, room_id, task_on, kind, assignee_id)
    values (p_booking, v_booking.room_id, greatest(v_booking.check_in, current_date), 'refresh', p_assignee);
  elsif p_status = 'cancelled' and v_booking.total_cents > 0
    and not exists (select 1 from public.meycitadel_ledger_entries
                    where booking_id = p_booking and kind = 'refund') then
    insert into public.meycitadel_ledger_entries (kind, amount_cents, profile_id, booking_id, note)
    values ('refund', -v_booking.total_cents, v_booking.profile_id, p_booking, 'Booking cancelled — stay refund');
  end if;
  return v_booking;
end $$;
