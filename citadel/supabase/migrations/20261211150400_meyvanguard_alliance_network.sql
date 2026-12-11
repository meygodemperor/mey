-- ============================================================================
-- Migration: meyvanguard_alliance_network
-- Purpose:   The agency network as data — agencies (founding is
--            threshold-free per the constitution: immediate active row,
--            founder recorded), alliances + memberships (private
--            agencies apply, identity intact), agency links for the
--            diagram routes, and pooled campaigns. Diagram nodes/edges
--            render FROM these rows. Acts gain an optional campaign.
-- ============================================================================

create table public.meyvanguard_agencies (
  id               uuid not null primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  ward_id          uuid references public.meyvanguard_wards (id) on delete set null,
  founder_hero_id  uuid references public.meyvanguard_heroes (id) on delete set null,
  kind             text not null default 'ward' check (kind in ('ward', 'private')),
  status           text not null default 'active' check (status in ('active', 'applicant', 'archived')),
  purpose          text not null default '',
  x                integer not null default 200,
  y                integer not null default 180,
  created_at       timestamptz not null default now()
);
comment on table public.meyvanguard_agencies is
  'Agencies — ward agencies and Private Agencies; x/y are diagram positions in the 400x360 box.';

create table public.meyvanguard_alliances (
  id         uuid not null primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  purpose    text not null default '',
  created_at timestamptz not null default now()
);
create table public.meyvanguard_alliance_members (
  id           uuid not null primary key default gen_random_uuid(),
  alliance_id  uuid not null references public.meyvanguard_alliances (id) on delete cascade,
  agency_id    uuid not null references public.meyvanguard_agencies (id) on delete cascade,
  status       text not null default 'member' check (status in ('member', 'applicant')),
  requested_by uuid references public.meyvanguard_heroes (id) on delete set null,
  joined_at    timestamptz not null default now(),
  unique (alliance_id, agency_id)
);
comment on table public.meyvanguard_alliance_members is
  'Alliance memberships — membership never dissolves an agency; private flags stay visible.';

create table public.meyvanguard_agency_links (
  agency_a_id uuid not null references public.meyvanguard_agencies (id) on delete cascade,
  agency_b_id uuid not null references public.meyvanguard_agencies (id) on delete cascade,
  check (agency_a_id < agency_b_id),
  primary key (agency_a_id, agency_b_id)
);
comment on table public.meyvanguard_agency_links is 'Diagram routes between agencies (canonical a<b ordering).';

create table public.meyvanguard_campaigns (
  id           uuid not null primary key default gen_random_uuid(),
  alliance_id  uuid references public.meyvanguard_alliances (id) on delete cascade,
  agency_id    uuid references public.meyvanguard_agencies (id) on delete set null,
  host_hero_id uuid references public.meyvanguard_heroes (id) on delete set null,
  title        text not null,
  purpose      text not null default '',
  status       text not null default 'active' check (status in ('active', 'done', 'archived')),
  created_at   timestamptz not null default now()
);
comment on table public.meyvanguard_campaigns is
  'Shared campaigns — pooled acts derive from member-agency acts tagged with the campaign.';
alter table public.meyvanguard_actions
  add column if not exists campaign_id uuid references public.meyvanguard_campaigns (id) on delete set null;

do $$
declare t text;
  pub text[] := array['meyvanguard_agencies','meyvanguard_alliances','meyvanguard_alliance_members',
    'meyvanguard_agency_links','meyvanguard_campaigns'];
begin
  foreach t in array pub loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
end $$;
grant insert, update on public.meyvanguard_agencies to authenticated;
create policy meyvanguard_agencies_founder_insert on public.meyvanguard_agencies
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_agencies.founder_hero_id and h.user_id = (select auth.uid())));
create policy meyvanguard_agencies_founder_update on public.meyvanguard_agencies
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_agencies.founder_hero_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_agencies.founder_hero_id and h.user_id = (select auth.uid())));
grant insert on public.meyvanguard_alliance_members, public.meyvanguard_agency_links, public.meyvanguard_campaigns to authenticated;
create policy meyvanguard_members_request_insert on public.meyvanguard_alliance_members
  for insert to authenticated
  with check (requested_by is null or exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_alliance_members.requested_by and h.user_id = (select auth.uid())));
create policy meyvanguard_campaigns_host_insert on public.meyvanguard_campaigns
  for insert to authenticated
  with check (host_hero_id is null or exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_campaigns.host_hero_id and h.user_id = (select auth.uid())));
create policy meyvanguard_links_insert on public.meyvanguard_agency_links
  for insert to authenticated with check (true);
