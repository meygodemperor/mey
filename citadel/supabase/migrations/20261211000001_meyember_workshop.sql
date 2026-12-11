-- ============================================================================
-- Migration: meyember_workshop
-- Purpose:   MeyEmber community workshop + tool library — the public tables
--            behind the seven direction pages (Sun home, Fire classes, Air
--            booking, Water members, Earth bays & tools, Sky council,
--            Abyss campaigns). All tables carry the meyember_ prefix so
--            they never collide with the other apps sharing this project.
-- Notes:     MeyEmber is a public, no-login community app (fictional
--            workshop, real persistence): the publishable key reads and
--            writes community rows, so RLS is enabled with permissive
--            anon policies bounded by CHECK constraints and unique keys
--            (one enrolment per member per class, one vote per voter per
--            proposal). No DELETE grant. Amounts are integer cents.
--            Seed timestamps are relative to now() so "today" on the
--            dashboard is populated whenever this is applied.
-- ============================================================================

create table public.meyember_bays (
  id         text not null primary key,
  name       text not null,
  kind       text not null default '',
  notes      text not null default '',
  sort_order integer not null default 0
);
comment on table public.meyember_bays is
  'MeyEmber work bays — bookable workbenches and tool-library homes.';

create table public.meyember_members (
  id          uuid not null primary key default gen_random_uuid(),
  name        text not null unique,
  trade       text not null default '',
  home_bay    text references public.meyember_bays(id),
  skills      text not null default '',
  tools_owned integer not null default 0 check (tools_owned >= 0),
  joined_on   date not null default current_date,
  bio         text not null default '',
  created_at  timestamptz not null default now()
);
comment on table public.meyember_members is
  'MeyEmber member directory — fictional members, searchable by name/trade/skill.';

create table public.meyember_tools (
  id          uuid not null primary key default gen_random_uuid(),
  asset_code  text not null unique,
  name        text not null,
  bay_id      text not null references public.meyember_bays(id),
  category    text not null default '',
  condition   text not null default 'Bench-ready'
              check (condition in ('Bench-ready', 'Worn', 'Needs service')),
  status      text not null default 'available'
              check (status in ('available', 'out', 'maintenance')),
  borrowed_by text,
  borrowed_at timestamptz,
  due_at      date,
  created_at  timestamptz not null default now()
);
comment on table public.meyember_tools is
  'MeyEmber tool library — borrow/return flips status + borrowed_by for real.';

create table public.meyember_classes (
  id             uuid not null primary key default gen_random_uuid(),
  title          text not null,
  instructor     text not null default '',
  bay_id         text references public.meyember_bays(id),
  level          text not null default 'All levels',
  starts_at      timestamptz not null,
  duration_hours numeric(4,1) not null default 2 check (duration_hours > 0),
  capacity       integer not null default 8 check (capacity > 0),
  price_cents    integer not null default 0 check (price_cents >= 0),
  description    text not null default '',
  created_at     timestamptz not null default now()
);
comment on table public.meyember_classes is 'MeyEmber class schedule — enrolments land in meyember_enrolments.';

create table public.meyember_enrolments (
  id          uuid not null primary key default gen_random_uuid(),
  class_id    uuid not null references public.meyember_classes(id) on delete cascade,
  member_name text not null,
  created_at  timestamptz not null default now(),
  unique (class_id, member_name)
);
comment on table public.meyember_enrolments is 'MeyEmber class enrolments — one seat per member per class.';

create table public.meyember_bookings (
  id          uuid not null primary key default gen_random_uuid(),
  bay_id      text not null references public.meyember_bays(id),
  member_name text not null,
  booking_date date not null,
  start_hour  integer not null check (start_hour between 6 and 20),
  hours       integer not null check (hours between 1 and 12),
  project     text not null default '',
  created_at  timestamptz not null default now()
);
comment on table public.meyember_bookings is 'MeyEmber workbench bookings — bay + date + start hour + hours.';

create table public.meyember_announcements (
  id         uuid not null primary key default gen_random_uuid(),
  title      text not null,
  body       text not null default '',
  pinned     boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.meyember_announcements is 'MeyEmber noticeboard — pinned announcements lead the home dashboard.';

create table public.meyember_proposals (
  id         uuid not null primary key default gen_random_uuid(),
  title      text not null,
  body       text not null default '',
  proposer   text not null default '',
  status     text not null default 'open' check (status in ('open', 'passed', 'tabled')),
  created_at timestamptz not null default now()
);
comment on table public.meyember_proposals is 'MeyEmber council proposals — votes in meyember_votes, one per voter.';

create table public.meyember_votes (
  id          uuid not null primary key default gen_random_uuid(),
  proposal_id uuid not null references public.meyember_proposals(id) on delete cascade,
  voter_name  text not null,
  stance      text not null check (stance in ('for', 'against')),
  created_at  timestamptz not null default now(),
  unique (proposal_id, voter_name)
);
comment on table public.meyember_votes is 'MeyEmber council votes — stance per voter per proposal, persisted.';

create table public.meyember_campaigns (
  id          uuid not null primary key default gen_random_uuid(),
  title       text not null,
  body        text not null default '',
  goal_cents  integer not null check (goal_cents > 0),
  deadline    date,
  created_at  timestamptz not null default now()
);
comment on table public.meyember_campaigns is 'MeyEmber repair fundraisers — raised = sum of meyember_contributions.';

create table public.meyember_contributions (
  id              uuid not null primary key default gen_random_uuid(),
  campaign_id     uuid not null references public.meyember_campaigns(id) on delete cascade,
  contributor_name text not null,
  amount_cents    integer not null check (amount_cents > 0),
  note            text not null default '',
  created_at      timestamptz not null default now()
);
comment on table public.meyember_contributions is 'MeyEmber campaign contributions — the live feed, newest first.';

-- ----------------------------------------------------------------------------
-- RLS: public community tables. Enable + scoped grants + permissive anon
-- policies; integrity lives in the CHECK/UNIQUE constraints above.
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
  tables text[] := array[
    'meyember_bays', 'meyember_members', 'meyember_tools', 'meyember_classes',
    'meyember_enrolments', 'meyember_bookings', 'meyember_announcements',
    'meyember_proposals', 'meyember_votes', 'meyember_campaigns',
    'meyember_contributions'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to anon, authenticated', t);
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (true)',
      t || '_public_read', t);
    execute format(
      'create policy %I on public.%I for insert to anon, authenticated with check (true)',
      t || '_public_insert', t);
    execute format(
      'create policy %I on public.%I for update to anon, authenticated using (true) with check (true)',
      t || '_public_update', t);
  end loop;
end $$;

create index meyember_tools_bay_idx on public.meyember_tools (bay_id, status);
create index meyember_bookings_bay_date_idx on public.meyember_bookings (bay_id, booking_date, start_hour);
create index meyember_enrolments_class_idx on public.meyember_enrolments (class_id);
create index meyember_votes_proposal_idx on public.meyember_votes (proposal_id);
create index meyember_contributions_campaign_idx on public.meyember_contributions (campaign_id, created_at desc);
create index meyember_classes_starts_idx on public.meyember_classes (starts_at);

-- ----------------------------------------------------------------------------
-- Seed — believable fictional workshop. Timestamps relative to now().
-- ----------------------------------------------------------------------------
insert into public.meyember_bays (id, name, kind, notes, sort_order) values
  ('bay-a', 'Bay A — Timber & Joinery', 'Woodwork', 'Bench bank of six, dust extraction on the north wall. Track saw lives here.', 1),
  ('bay-b', 'Bay B — Metal & Forge', 'Metalwork', 'Forge hearth, MIG station, two vices. Ear defenders by the door.', 2),
  ('bay-c', 'Bay C — Bench Electronics', 'Electronics', 'ESD mats, fume extraction, rework station. No coffee within reach of the boards.', 3),
  ('bay-d', 'Bay D — Cycles & Odd Jobs', 'Bikes / general', 'Wall-mounted bike stands and the odd-job bench. Hose bib outside.', 4),
  ('bay-e', 'Bay E — Kiln & Print', 'Ceramics / print', 'Kiln corner, slab roller, and the etching press. Clay stays in Bay E.', 5);

insert into public.meyember_members (name, trade, home_bay, skills, tools_owned, joined_on, bio) values
  ('Marta Kowalski', 'Joiner', 'bay-a', 'Dovetails, bent lamination, sharpening', 14, '2023-03-04', 'Ex-boatbuilder. Runs the Saturday sharpening circle and insists every chisel goes home sharper than it arrived.'),
  ('Deon Petersen', 'Welder & fabricator', 'bay-b', 'MIG welding, gate hinges, steel furniture', 9, '2022-11-19', 'Built half the workshop racking. Signs off forge work and keeps the extraction fan honest.'),
  ('Aisha Rahman', 'Electronics repairer', 'bay-c', 'Board-level repair, soldering, fault-finding', 21, '2023-07-01', 'Fixes toasters, radios and one memorable synthesiser. Teaches the soldering class most months.'),
  ('Tom Lindqvist', 'Bicycle mechanic', 'bay-d', 'Wheel building, brake & gear setup, frame alignment', 11, '2024-01-27', 'Pro bike mechanic on weekends. Runs the fix-a-bike mornings for neighbours with squeaky everything.'),
  ('Priya Nair', 'Potter', 'bay-e', 'Wheel throwing, kiln loading, glaze chemistry', 7, '2022-05-14', 'Kiln keeper. Keeps the firing log like a ship captain. Her seconds shelf funds the tool library.'),
  ('Jonas Weber', 'Woodworker', 'bay-a', 'Roubo bench builds, hand planes, timber grading', 16, '2023-09-30', 'Newest bench builder in Bay A. Grading timber is his love language.'),
  ('Grace Mbeki', 'Upholsterer', 'bay-c', 'Drop-in seats, webbing, fabric repair', 6, '2024-04-08', 'Rescues mid-century chairs from skips. Her taster class fills in an hour.'),
  ('Ravi Chandran', 'Machinist', 'bay-b', 'Lathe work, milling, thread cutting', 18, '2022-08-23', 'Ex-toolroom machinist. The lathe only makes sense when Ravi is explaining it.'),
  ('Elif Demir', 'Textile mender', 'bay-e', 'Visible mending, sail repair, soft furnishings', 5, '2023-12-02', 'Runs the mending circle on Thursdays. Believes a darn is a signature.'),
  ('Sam Okafor', 'Plumber', 'bay-d', 'Bathroom rough-in, press fittings, leak detection', 12, '2024-06-15', 'Keeps Bay D''s odd-job bench stocked and the workshop''s own leaks legendary.'),
  ('Ingrid Halvorsen', 'Bookbinder', 'bay-e', 'Case binding, box making, paper marbling', 8, '2023-02-11', 'Binds the workshop''s own logbooks by hand. Smells faintly of wheat paste and satisfaction.'),
  ('Yusuf Adeyemi', 'AV & synth repairer', 'bay-c', 'Speakers, tape decks, modular synth modules', 13, '2024-10-05', 'Bay C''s second bench. If it hums wrong, Yusuf knows why.');

insert into public.meyember_tools (asset_code, name, bay_id, category, condition, status, borrowed_by, borrowed_at, due_at) values
  ('MB-A-001', 'Track saw 1400', 'bay-a', 'Power tools', 'Bench-ready', 'available', null, null, null),
  ('MB-A-002', 'Circular saw 185mm', 'bay-a', 'Power tools', 'Worn', 'out', 'Jonas Weber', now() - interval '2 days', current_date + 2),
  ('MB-A-003', 'Thickness planer', 'bay-a', 'Machines', 'Bench-ready', 'available', null, null, null),
  ('MB-A-004', 'Chisel set, Japanese 6-piece', 'bay-a', 'Hand tools', 'Bench-ready', 'out', 'Marta Kowalski', now() - interval '5 days', current_date + 1),
  ('MB-B-001', 'MIG welder 160A', 'bay-b', 'Welding', 'Bench-ready', 'out', 'Ravi Chandran', now() - interval '1 day', current_date + 4),
  ('MB-B-002', 'Angle grinder 125mm', 'bay-b', 'Power tools', 'Worn', 'available', null, null, null),
  ('MB-B-003', 'Plasma cutter (shared)', 'bay-b', 'Metalwork', 'Needs service', 'maintenance', null, null, null),
  ('MB-B-004', 'Lathe tooling set', 'bay-b', 'Machines', 'Bench-ready', 'available', null, null, null),
  ('MB-C-001', 'Oscilloscope, 100MHz', 'bay-c', 'Instruments', 'Bench-ready', 'available', null, null, null),
  ('MB-C-002', 'Soldering station + fume arm', 'bay-c', 'Bench electronics', 'Bench-ready', 'out', 'Yusuf Adeyemi', now() - interval '3 days', current_date + 3),
  ('MB-C-003', 'Hot-air rework station', 'bay-c', 'Bench electronics', 'Bench-ready', 'available', null, null, null),
  ('MB-C-004', 'Multimeter set (x3)', 'bay-c', 'Instruments', 'Worn', 'available', null, null, null),
  ('MB-D-001', 'Bike repair stand', 'bay-d', 'Cycles', 'Bench-ready', 'out', 'Tom Lindqvist', now() - interval '4 days', current_date + 1),
  ('MB-D-002', 'Wheel truing stand', 'bay-d', 'Cycles', 'Bench-ready', 'available', null, null, null),
  ('MB-D-003', 'Torque wrench set', 'bay-d', 'Hand tools', 'Bench-ready', 'available', null, null, null),
  ('MB-E-001', 'Etching press (shared)', 'bay-e', 'Print', 'Bench-ready', 'available', null, null, null),
  ('MB-E-002', 'Kiln shelf trolley', 'bay-e', 'Ceramics', 'Worn', 'maintenance', null, null, null);

insert into public.meyember_classes (title, instructor, bay_id, level, starts_at, duration_hours, capacity, price_cents, description) values
  ('Weld a bookshelf bracket', 'Deon Petersen', 'bay-b', 'Beginner', now() + interval '3 hours', 2.5, 8, 25000,
   'First welds, first brackets. MIG basics, clamping, and a bracket that will actually hold a shelf. All PPE provided; bring work clothes you don''t love.'),
  ('Soldering & board-level repair', 'Aisha Rahman', 'bay-c', 'Intermediate', now() + interval '27 hours', 3, 6, 30000,
   'Fault-find a dead board, reflow a joint, replace a through-hole component. Bring one broken thing from home — radios and toasters especially welcome.'),
  ('Dovetails by hand', 'Marta Kowalski', 'bay-a', 'All levels', now() + interval '51 hours', 4, 9, 20000,
   'Mark, saw, chop, pare. Leave with a lidded dovetail box and the muscle memory to make the next ten.'),
  ('Bike brakes & gears, properly', 'Tom Lindqvist', 'bay-d', 'Beginner', now() + interval '75 hours', 2, 10, 15000,
   'Cable pulls, barrel adjusters, and quiet gears. Your bike stops when you ask it to, by the end.'),
  ('Kiln loading without tears', 'Priya Nair', 'bay-e', 'Intermediate', now() + interval '99 hours', 2.5, 5, 35000,
   'Staggered stacking, shelf spacing and the firing log. For members who have fired but lost work in the load.'),
  ('Upholstery taster: a drop-in seat', 'Grace Mbeki', 'bay-c', 'Beginner', now() + interval '123 hours', 3, 7, 22000,
   'Webbing, hessian, foam and a finished dining-chair seat. One sorry skip-chair rescued per student.');

insert into public.meyember_enrolments (class_id, member_name)
select c.id, v.member from public.meyember_classes c
join (values
  ('Weld a bookshelf bracket', 'Jonas Weber'),
  ('Weld a bookshelf bracket', 'Sam Okafor'),
  ('Weld a bookshelf bracket', 'Yusuf Adeyemi'),
  ('Soldering & board-level repair', 'Grace Mbeki'),
  ('Soldering & board-level repair', 'Ingrid Halvorsen'),
  ('Dovetails by hand', 'Deon Petersen'),
  ('Dovetails by hand', 'Elif Demir'),
  ('Dovetails by hand', 'Tom Lindqvist'),
  ('Bike brakes & gears, properly', 'Priya Nair'),
  ('Bike brakes & gears, properly', 'Marta Kowalski'),
  ('Kiln loading without tears', 'Elif Demir'),
  ('Upholstery taster: a drop-in seat', 'Aisha Rahman'),
  ('Upholstery taster: a drop-in seat', 'Sam Okafor')
) as v(title, member) on v.title = c.title;

insert into public.meyember_bookings (bay_id, member_name, booking_date, start_hour, hours, project) values
  ('bay-a', 'Marta Kowalski', current_date, 9, 3, 'Oak bench commission — glue-up'),
  ('bay-c', 'Aisha Rahman', current_date, 10, 4, 'Radio restoration, three chassis on the bench'),
  ('bay-b', 'Deon Petersen', current_date, 14, 2, 'Gate hinge jig for the side entrance'),
  ('bay-d', 'Tom Lindqvist', current_date + 1, 9, 3, 'Wheel build: 700c touring pair'),
  ('bay-a', 'Jonas Weber', current_date + 1, 13, 4, 'Roubo bench top, second flattening'),
  ('bay-e', 'Priya Nair', current_date + 1, 10, 2, 'Bisque load — shelves 1 to 4');

insert into public.meyember_announcements (title, body, pinned, created_at) values
  ('Forge extraction fan serviced Tuesday', 'Bay B is closed Tuesday morning while the extraction fan is serviced. Forge work resumes at noon — Deon will confirm once the airflow test passes.', true, now() - interval '1 day'),
  ('Hot-air rework station is live in Bay C', 'The new rework station (MB-C-003) is signed off and on the library shelf. Aisha is running a 20-minute induction at Saturday open bench.', false, now() - interval '2 days'),
  ('Tool returns: wipe, sign, shelf', 'Three tools are a day overdue (ledger by the door). Please wipe down, sign the return column, and shelf by asset code — no bench-leaving, however handsome the bench.', false, now() - interval '3 days');

insert into public.meyember_proposals (title, body, proposer, status, created_at) values
  ('Buy a second MIG welder for Bay B', 'One welder, eight people waiting. A second 160A set ends the queue and lets evening classes run without a booking war. Budget R6,800 from the tool-library fund.', 'Deon Petersen', 'open', now() - interval '2 days'),
  ('Extend Saturday opening to 20:00 in summer', 'Saturday closes at 18:00 and the queue for benches trails out the door. Trial a 20:00 close December to February; stewards volunteer by rota.', 'Elif Demir', 'open', now() - interval '1 day'),
  ('Replace the cracked kiln shelves', 'Four shelves are cracked and firing losses are up. Replacement set quoted at R3,150 — Priya has the quote pinned in Bay E.', 'Priya Nair', 'passed', now() - interval '6 days');

insert into public.meyember_votes (proposal_id, voter_name, stance)
select p.id, v.voter, v.stance from public.meyember_proposals p
join (values
  ('Buy a second MIG welder for Bay B', 'Marta Kowalski', 'for'),
  ('Buy a second MIG welder for Bay B', 'Aisha Rahman', 'for'),
  ('Buy a second MIG welder for Bay B', 'Tom Lindqvist', 'for'),
  ('Buy a second MIG welder for Bay B', 'Priya Nair', 'for'),
  ('Buy a second MIG welder for Bay B', 'Jonas Weber', 'for'),
  ('Buy a second MIG welder for Bay B', 'Grace Mbeki', 'for'),
  ('Buy a second MIG welder for Bay B', 'Ravi Chandran', 'against'),
  ('Extend Saturday opening to 20:00 in summer', 'Elif Demir', 'for'),
  ('Extend Saturday opening to 20:00 in summer', 'Yusuf Adeyemi', 'for'),
  ('Extend Saturday opening to 20:00 in summer', 'Sam Okafor', 'for'),
  ('Extend Saturday opening to 20:00 in summer', 'Marta Kowalski', 'against'),
  ('Extend Saturday opening to 20:00 in summer', 'Deon Petersen', 'against'),
  ('Replace the cracked kiln shelves', 'Priya Nair', 'for'),
  ('Replace the cracked kiln shelves', 'Elif Demir', 'for'),
  ('Replace the cracked kiln shelves', 'Ingrid Halvorsen', 'for'),
  ('Replace the cracked kiln shelves', 'Aisha Rahman', 'for'),
  ('Replace the cracked kiln shelves', 'Tom Lindqvist', 'for'),
  ('Replace the cracked kiln shelves', 'Jonas Weber', 'for'),
  ('Replace the cracked kiln shelves', 'Grace Mbeki', 'for'),
  ('Replace the cracked kiln shelves', 'Yusuf Adeyemi', 'for')
) as v(title, voter, stance) on v.title = p.title;

insert into public.meyember_campaigns (title, body, goal_cents, deadline) values
  ('Re-roof the lean-to & fix the forge flue', 'The lean-to roof leaks onto the timber store and the forge flue needs repointing before the summer firing season. Quote is in hand; every rand moves a bucket count down.', 850000, current_date + 45),
  ('Second kiln — keep the waiting list moving', 'The kiln waiting list is three weeks deep. A second-hand top-loader doubles firing capacity and keeps class prices where they are.', 1400000, current_date + 90),
  ('Tool library: 20 new bench tools', 'Track saws, soldering irons and one very patient planer. This round funds the bench-tool shelf that Bay A and Bay C share.', 420000, current_date + 30);

insert into public.meyember_contributions (campaign_id, contributor_name, amount_cents, note, created_at)
select c.id, v.contributor, v.amount, v.note, now() - v.age_hours * interval '1 hour'
from public.meyember_campaigns c
join (values
  ('Re-roof the lean-to & fix the forge flue', 'Marta Kowalski', 50000, 'For the dry timber. Also: buckets.', 5),
  ('Re-roof the lean-to & fix the forge flue', 'Deon Petersen', 75000, 'Flue money. I will repoint it myself.', 30),
  ('Re-roof the lean-to & fix the forge flue', 'Anonymous (Bay A)', 20000, 'Tea fund top-up too.', 52),
  ('Second kiln — keep the waiting list moving', 'Priya Nair', 150000, 'Seed money, from the seconds shelf.', 8),
  ('Second kiln — keep the waiting list moving', 'Elif Demir', 30000, 'For shorter waits and happier pots.', 26),
  ('Second kiln — keep the waiting list moving', 'Ingrid Halvorsen', 10000, '', 74),
  ('Tool library: 20 new bench tools', 'Aisha Rahman', 25000, 'For the third multimeter. Again.', 3),
  ('Tool library: 20 new bench tools', 'Tom Lindqvist', 15000, 'Torque wrenches for everyone.', 20),
  ('Tool library: 20 new bench tools', 'Yusuf Adeyemi', 40000, 'Bench C solidarity.', 49),
  ('Tool library: 20 new bench tools', 'Sam Okafor', 10000, 'Odd-job bench matches.', 96)
) as v(title, contributor, amount, note, age_hours) on v.title = c.title;
