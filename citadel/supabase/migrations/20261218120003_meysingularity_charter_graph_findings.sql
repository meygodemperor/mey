-- MeySingularity charter + research graph + findings (FK order:
-- profiles -> charter_docs -> charter_revisions; profiles ->
-- research_links; profiles -> findings). Charter revisions are
-- insert-only: a new version is a new row, history is never rewritten.
-- Findings: public (anon) may read only published rows; lab members
-- read and write everything, authorship-checked.

create table public.meysingularity_charter_docs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  created_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.meysingularity_charter_revisions (
  id uuid primary key default gen_random_uuid(),
  charter_id uuid not null references public.meysingularity_charter_docs (id) on delete cascade,
  version int not null check (version >= 1),
  title text not null,
  body text not null default '',
  change_note text not null default '',
  authored_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (charter_id, version)
);

create table public.meysingularity_research_links (
  id uuid primary key default gen_random_uuid(),
  from_kind text not null check (from_kind in ('experiment', 'eval', 'charter', 'journal', 'finding')),
  from_id uuid not null,
  to_kind text not null check (to_kind in ('experiment', 'eval', 'charter', 'journal', 'finding')),
  to_id uuid not null,
  note text not null default '',
  created_by uuid not null references public.meysingularity_profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.meysingularity_findings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  body text not null default '',
  published boolean not null default false,
  published_at timestamptz,
  author_id uuid not null references public.meysingularity_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index meysingularity_charter_revisions_charter_idx
  on public.meysingularity_charter_revisions (charter_id, version desc);
create index meysingularity_research_links_from_idx
  on public.meysingularity_research_links (from_kind, from_id);
create index meysingularity_findings_published_idx
  on public.meysingularity_findings (published, published_at desc);

alter table public.meysingularity_charter_docs enable row level security;
alter table public.meysingularity_charter_revisions enable row level security;
alter table public.meysingularity_research_links enable row level security;
alter table public.meysingularity_findings enable row level security;

create policy meysingularity_charter_docs_select on public.meysingularity_charter_docs
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_charter_docs_insert on public.meysingularity_charter_docs
  for insert to authenticated with check (created_by = (select auth.uid()));

create policy meysingularity_charter_revisions_select on public.meysingularity_charter_revisions
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_charter_revisions_insert on public.meysingularity_charter_revisions
  for insert to authenticated with check (authored_by = (select auth.uid()));

create policy meysingularity_links_select on public.meysingularity_research_links
  for select to authenticated using ((select auth.uid()) is not null);
create policy meysingularity_links_insert on public.meysingularity_research_links
  for insert to authenticated with check (created_by = (select auth.uid()));
create policy meysingularity_links_delete on public.meysingularity_research_links
  for delete to authenticated using (created_by = (select auth.uid()));

create policy meysingularity_findings_select on public.meysingularity_findings
  for select using (published = true or (select auth.uid()) is not null);
create policy meysingularity_findings_insert on public.meysingularity_findings
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy meysingularity_findings_update on public.meysingularity_findings
  for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
