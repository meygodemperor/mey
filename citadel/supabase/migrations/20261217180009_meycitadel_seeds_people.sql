-- meycitadel seeds part 2: people (demo keeper + guests; user_id stays
-- null until scripts/seed-auth.mjs links the auth users by slug),
-- bookings in every live state, and their ledger rows.
-- FK order: profiles -> bookings -> ledger/tasks.
insert into public.meycitadel_profiles (id, slug, handle, display_name, kind, bio, home_city)
values
  ('c17b0000-c17b-4000-8000-000000000001', 'siya-k', '@siya', 'Siya Keeper', 'keeper',
   'House keeper of the first sanctuary. Runs the board, the rota, and the morning sit bell.', 'Cape Town'),
  ('c17b0000-c17b-4000-8000-000000000002', 'nala-g', '@nala', 'Nala Guest', 'guest',
   'Demo guest seat. On Stillpoint this week; keeps a journal.', 'Cape Town'),
  ('c17b0000-c17b-4000-8000-000000000003', 'morne-v', '@morne', 'Morne Visitor', 'guest',
   'In the Cloister Cell now. Walked the mountain on day one.', 'Stellenbosch'),
  ('c17b0000-c17b-4000-8000-000000000004', 'pieter-c', '@pieter', 'Pieter Cook', 'guest',
   'House cook and weekend housekeeping. Cooks the silence-hour meals.', 'Muizenberg')
on conflict (id) do nothing;

insert into public.meycitadel_bookings
  (id, profile_id, room_id, sanctuary_id, check_in, check_out, guests, status, total_cents)
values
  ('c17c0000-c17c-4000-8000-000000000001',
   'c17b0000-c17b-4000-8000-000000000002', 'c17a0000-c17a-4000-8000-000000000004',
   'c17a0000-c17a-4000-8000-000000000001',
   current_date + 7, current_date + 10, 2, 'confirmed', 780000),
  ('c17c0000-c17c-4000-8000-000000000002',
   'c17b0000-c17b-4000-8000-000000000003', 'c17a0000-c17a-4000-8000-000000000002',
   'c17a0000-c17a-4000-8000-000000000001',
   current_date - 1, current_date + 2, 1, 'checked_in', 435000),
  ('c17c0000-c17c-4000-8000-000000000003',
   'c17b0000-c17b-4000-8000-000000000003', 'c17a0000-c17a-4000-8000-000000000003',
   'c17a0000-c17a-4000-8000-000000000001',
   current_date - 10, current_date - 7, 2, 'checked_out', 630000)
on conflict (id) do nothing;

insert into public.meycitadel_ledger_entries (kind, amount_cents, profile_id, booking_id, note)
select 'stay', b.total_cents, b.profile_id, b.id, 'Seeded stay — ' || r.name
from public.meycitadel_bookings b
join public.meycitadel_rooms r on r.id = b.room_id
where b.id in ('c17c0000-c17c-4000-8000-000000000001',
               'c17c0000-c17c-4000-8000-000000000002',
               'c17c0000-c17c-4000-8000-000000000003')
  and not exists (select 1 from public.meycitadel_ledger_entries l
                  where l.booking_id = b.id and l.kind = 'stay');

insert into public.meycitadel_ledger_entries (kind, amount_cents, profile_id, note)
select 'donation', 50000, 'c17b0000-c17b-4000-8000-000000000002', 'Seeded donation — garden fund'
where not exists (select 1 from public.meycitadel_ledger_entries
                  where kind = 'donation' and note like 'Seeded donation%');

-- Housekeeping: yesterday's turnover done; today's refresh queued.
insert into public.meycitadel_housekeeping_tasks
  (booking_id, room_id, task_on, kind, status, assignee_id, completed_at)
select 'c17c0000-c17c-4000-8000-000000000003', 'c17a0000-c17a-4000-8000-000000000003',
       current_date - 7, 'turnover', 'done', 'c17b0000-c17b-4000-8000-000000000004', now()
where not exists (select 1 from public.meycitadel_housekeeping_tasks
                  where booking_id = 'c17c0000-c17c-4000-8000-000000000003' and kind = 'turnover');

insert into public.meycitadel_housekeeping_tasks
  (booking_id, room_id, task_on, kind, status, assignee_id)
select 'c17c0000-c17c-4000-8000-000000000002', 'c17a0000-c17a-4000-8000-000000000002',
       current_date, 'refresh', 'queued', 'c17b0000-c17b-4000-8000-000000000004'
where not exists (select 1 from public.meycitadel_housekeeping_tasks
                  where booking_id = 'c17c0000-c17c-4000-8000-000000000002' and kind = 'refresh');
