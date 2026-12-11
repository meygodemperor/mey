-- ============================================================================
-- Migration: meyvanguard_agency_ops
-- Purpose:   Ward operations console — fault reports through a real
--            status machine (reported -> triaged -> in-progress ->
--            resolved, reopen resolved -> reported by reporter only,
--            every transition attribution-stamped in an immutable
--            event log), report-level backs, and ward events + RSVPs.
-- Notes:     Existing statuses migrate: open -> reported,
--            in progress -> in-progress, fixed -> resolved.
-- ============================================================================

alter table public.meyvanguard_reports drop constraint if exists meyvanguard_reports_status_check;
alter table public.meyvanguard_reports
  add column if not exists photo_path text,
  add column if not exists last_actor_hero_id uuid references public.meyvanguard_heroes (id) on delete set null,
  add column if not exists last_actor_at timestamptz;
update public.meyvanguard_reports set status = 'reported' where status = 'open';
update public.meyvanguard_reports set status = 'in-progress' where status = 'in progress';
update public.meyvanguard_reports set status = 'resolved' where status = 'fixed';
alter table public.meyvanguard_reports
  add constraint meyvanguard_reports_status_check
  check (status in ('reported', 'triaged', 'in-progress', 'resolved'));
comment on table public.meyvanguard_reports is
  'Fault reports — status machine reported->triaged->in-progress->resolved (reopen by reporter); transitions in report_events.';

create table public.meyvanguard_report_events (
  id           uuid not null primary key default gen_random_uuid(),
  report_id    uuid not null references public.meyvanguard_reports (id) on delete cascade,
  from_status  text,
  to_status    text not null,
  hero_id      uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  created_at   timestamptz not null default now()
);
comment on table public.meyvanguard_report_events is
  'Immutable attribution log of report transitions — who moved what, when.';
create index meyvanguard_report_events_idx on public.meyvanguard_report_events (report_id, created_at);

alter table public.meyvanguard_report_backs
  alter column service_id drop not null,
  add column if not exists report_id uuid references public.meyvanguard_reports (id) on delete cascade,
  add constraint meyvanguard_backs_one_target check ((service_id is not null)::int + (report_id is not null)::int = 1);
create unique index meyvanguard_backs_report_uniq
  on public.meyvanguard_report_backs (report_id, hero_id) where report_id is not null;
comment on table public.meyvanguard_report_backs is
  'Back-a-repair endorsements — per service or per report, one per hero per target.';

create table public.meyvanguard_events (
  id           uuid not null primary key default gen_random_uuid(),
  ward_id      uuid not null references public.meyvanguard_wards (id) on delete cascade,
  host_hero_id uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  title        text not null check (length(title) between 3 and 200),
  place        text not null default '',
  starts_at    timestamptz not null,
  created_at   timestamptz not null default now()
);
comment on table public.meyvanguard_events is 'Ward meetings/events posted by an agency host hero.';
create table public.meyvanguard_event_rsvps (
  id         uuid not null primary key default gen_random_uuid(),
  event_id   uuid not null references public.meyvanguard_events (id) on delete cascade,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, hero_id)
);
create index meyvanguard_events_ward_idx on public.meyvanguard_events (ward_id, starts_at);

do $$
declare t text;
  pub text[] := array['meyvanguard_report_events','meyvanguard_events','meyvanguard_event_rsvps'];
  own text[] := array['meyvanguard_report_events','meyvanguard_event_rsvps'];
begin
  foreach t in array pub loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
  foreach t in array own loop
    execute format('grant insert, update, delete on table public.%I to authenticated', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (exists (select 1 from public.meyvanguard_heroes h where h.id = %I.hero_id and h.user_id = (select auth.uid())))',
      t || '_own_insert', t, t);
  end loop;
end $$;
-- events use host_hero_id instead of hero_id for the own-insert check.
grant insert, update, delete on public.meyvanguard_events to authenticated;
create policy meyvanguard_events_host_insert on public.meyvanguard_events
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_events.host_hero_id and h.user_id = (select auth.uid())));
grant insert, delete on public.meyvanguard_event_rsvps to authenticated;
create policy meyvanguard_rsvps_own_delete on public.meyvanguard_event_rsvps
  for delete to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_event_rsvps.hero_id and h.user_id = (select auth.uid())));
revoke update, delete on public.meyvanguard_report_events from authenticated;
drop policy meyvanguard_report_events_own_insert on public.meyvanguard_report_events;
grant insert on public.meyvanguard_report_events to authenticated;
create policy meyvanguard_report_events_insert on public.meyvanguard_report_events
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_report_events.hero_id and h.user_id = (select auth.uid())));
-- Any seated hero may advance a report (route enforces the machine,
-- the reporter-only reopen, and stamps attribution).
drop policy meyvanguard_reports_advance on public.meyvanguard_reports;
create policy meyvanguard_reports_advance on public.meyvanguard_reports
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid())));
do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_reports;
exception when duplicate_object then null; end $$;
