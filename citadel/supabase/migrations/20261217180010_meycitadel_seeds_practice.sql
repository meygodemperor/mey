-- meycitadel seeds part 3: Nala's Stillpoint enrolment + completions,
-- her journal, keeper announcements, and this week's rota.
-- FK order: profiles/programmes -> enrolments -> completions; profiles
-- -> journal/announcements/rota.
insert into public.meycitadel_enrolments (id, profile_id, programme_id, started_on, status)
values (
  'c17d0000-c17d-4000-8000-000000000001',
  'c17b0000-c17b-4000-8000-000000000002',
  'c17a0000-c17a-4000-8000-000000000010',
  current_date - 2, 'active'
) on conflict (profile_id, programme_id) do nothing;

-- Day 0 dawn sit + silence hour, day 1 dawn sit: progress 3 of 42 items.
insert into public.meycitadel_practice_completions (enrolment_id, item_id, done_on, note)
select e.id, i.id, e.started_on + i.day_offset, 'Seeded completion'
from public.meycitadel_enrolments e
join public.meycitadel_programme_items i on i.programme_id = e.programme_id
where e.id = 'c17d0000-c17d-4000-8000-000000000001'
  and ((i.day_offset = 0 and i.sort in (1, 2)) or (i.day_offset = 1 and i.sort = 1))
on conflict (enrolment_id, item_id, done_on) do nothing;

insert into public.meycitadel_journal_entries (profile_id, client_id, title, body, mood, entry_on)
values
  ('c17b0000-c17b-4000-8000-000000000002', 'c17d0000-c17d-4000-8000-000000000011',
   'First sit, first quiet', 'Sat at dawn. The mountain did not care and that helped. Wrote three lines and stopped performing for the page.', 'settled', current_date - 2),
  ('c17b0000-c17b-4000-8000-000000000002', 'c17d0000-c17d-4000-8000-000000000012',
   'Silence hour held', 'Kept the silence hour past the bell. Notifications live in another building here — that is the whole design.', 'quiet', current_date - 1)
on conflict (profile_id, client_id) do nothing;

insert into public.meycitadel_announcements (sanctuary_id, author_id, title, body, pinned)
values
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000001',
   'House silence kept from 20:00', 'The house goes quiet at eight. Sits, walks and meals continue; voices rest until the dawn sit.', true),
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000001',
   'Mountain walk leaves at 10:00 sharp', 'Boots, water, wind layer. The walk is ninety minutes and returns for the training session.', false),
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000004',
   'Kitchen hours', 'Breakfast after the dawn sit, lunch in silence, supper at 18:30. Tell me allergies at the door, not the table.', false)
on conflict do nothing;

insert into public.meycitadel_rota_shifts (sanctuary_id, profile_id, role, shift_on, starts_minutes, ends_minutes, notes)
values
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000001', 'keeper', current_date, 360, 1200, 'Board, bell, arrivals.'),
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000001', 'keeper', current_date + 1, 360, 1200, 'Board, bell, arrivals.'),
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000004', 'cook', current_date, 420, 1140, 'Three meals; silence-hour lunch.'),
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000004', 'housekeeping', current_date, 600, 900, 'Refresh the Cloister Cell; turnover on checkout.'),
  ('c17a0000-c17a-4000-8000-000000000001', 'c17b0000-c17b-4000-8000-000000000003', 'guide', current_date + 1, 600, 750, 'Mountain walk, ten o clock.')
on conflict do nothing;
