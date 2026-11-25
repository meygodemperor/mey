-- ============================================================================
-- Migration: meycult_tickets
-- Project:   flyrydqrlpoulplblmwy (MeyCult's own Supabase project)
-- Purpose:   The Golden Ticket raffle backend. Each printed flyer carries a
--            unique code; printing registers the code here so paper and the
--            ledger always agree. One winner per cult is drawn from claimed
--            codes at the Unveil.
-- Notes:     Fail-closed RLS — no anon/authenticated access. Rows are written
--            only by a trusted server using the service-role key (bypasses
--            RLS). Self-contained to the MeyCult project.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Batches — one row per bulk-print run (audit)
-- ----------------------------------------------------------------------------
create table if not exists public.meycult_ticket_batches (
  batch       uuid primary key default gen_random_uuid(),
  counts      jsonb not null,
  total       integer not null,
  created_at  timestamptz not null default now()
);

comment on table public.meycult_ticket_batches is
  'One row per bulk-print run — how many tickets of each cult were produced.';

-- ----------------------------------------------------------------------------
-- 2. Tickets — one per printed flyer
-- ----------------------------------------------------------------------------
create table if not exists public.meycult_tickets (
  code        text primary key,
  cult        text not null
              check (cult in ('cross', 'illuminati', 'masonry', 'god', 'way', 'mandala', 'void')),
  batch       uuid not null references public.meycult_ticket_batches(batch) on delete cascade,
  prize       numeric(24, 6) not null default 4444444,
  printed_at  timestamptz not null default now(),
  claimed     boolean not null default false,
  claimed_by  uuid references auth.users(id) on delete set null,
  claimed_at  timestamptz
);

comment on table public.meycult_tickets is
  'Golden Ticket codes — one per printed flyer. Claimed at /occult/ticket; one winner per cult drawn at the Unveil.';

create index if not exists meycult_tickets_cult_claimed_idx
  on public.meycult_tickets (cult, claimed);
create index if not exists meycult_tickets_batch_idx
  on public.meycult_tickets (batch);

-- ----------------------------------------------------------------------------
-- 3. Fail-closed RLS — trusted server (service role) only
-- ----------------------------------------------------------------------------
alter table public.meycult_tickets enable row level security;
alter table public.meycult_ticket_batches enable row level security;

revoke all on table public.meycult_tickets from anon, authenticated;
revoke all on table public.meycult_ticket_batches from anon, authenticated;
