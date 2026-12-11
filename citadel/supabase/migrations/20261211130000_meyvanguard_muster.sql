-- ============================================================================
-- Migration: meyvanguard_muster
-- Purpose:   MeyVanguard muster roll — the join form on every direction
--            seat and the squad-board signups on the Call seat. One
--            table, meyvanguard_ prefixed like every app-private table
--            on the shared project.
-- Notes:     Public manifesto site — everything else is read-only
--            content. The roll is insert-only for anon: heroes write
--            their name in the book, nobody reads the book back through
--            the publishable key (RLS on, no SELECT policy, no grants
--            beyond insert). Kind distinguishes muster signups from
--            squad-board hand-raises; squad carries the looking-for
--            line answered. Email shape is enforced by CHECK.
-- ============================================================================

create table public.meyvanguard_muster (
  id         uuid not null primary key default gen_random_uuid(),
  kind       text not null default 'muster' check (kind in ('muster', 'squad')),
  name       text,
  email      text not null check (email like '%@%' and length(email) <= 254),
  ward       text,
  squad      text,
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_muster is
  'MeyVanguard muster roll — join-form signups and squad-board hand-raises. Insert-only for anon; the roll is never publicly readable.';

alter table public.meyvanguard_muster enable row level security;
revoke all on table public.meyvanguard_muster from anon, authenticated;
grant insert on table public.meyvanguard_muster to anon, authenticated;
create policy meyvanguard_muster_insert on public.meyvanguard_muster
  for insert to anon, authenticated
  with check (true);

create index meyvanguard_muster_created_idx on public.meyvanguard_muster (created_at desc);
