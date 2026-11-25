-- ============================================================================
-- Migration: mey_pwa
-- Purpose:   Offline-first kit backend. Shared push subscriptions plus the
--            MeyAwakening seat-state reference table — the first local-first
--            store; future seat models follow the same shape.
-- Notes:     Owner RLS throughout — a signed-in user touches only their rows.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Push subscriptions — shared `mey_` table, every Mey app server may fan out
-- ----------------------------------------------------------------------------
create table if not exists public.mey_push_subscriptions (
  user_id    uuid not null references auth.users(id) on delete cascade,
  endpoint   text not null,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

comment on table public.mey_push_subscriptions is
  'Web-push subscriptions — one row per user per device endpoint. Written by the user, read by send routes.';

alter table public.mey_push_subscriptions enable row level security;

grant select, insert, update, delete on table public.mey_push_subscriptions to authenticated;

create policy "mey_push_subscriptions: owner select"
  on public.mey_push_subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "mey_push_subscriptions: owner insert"
  on public.mey_push_subscriptions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "mey_push_subscriptions: owner update"
  on public.mey_push_subscriptions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "mey_push_subscriptions: owner delete"
  on public.mey_push_subscriptions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. Seat state — MeyAwakening reference store (one row per user per seat)
-- ----------------------------------------------------------------------------
create table if not exists public.meyawakening_seat_state (
  user_id    uuid not null references auth.users(id) on delete cascade,
  seat       text not null,
  state      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, seat)
);

comment on table public.meyawakening_seat_state is
  'Local-first seat progress — the client mirror is the source of truth; this table is where mirrors converge.';

alter table public.meyawakening_seat_state enable row level security;

grant select, insert, update, delete on table public.meyawakening_seat_state to authenticated;

create policy "meyawakening_seat_state: owner select"
  on public.meyawakening_seat_state for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyawakening_seat_state: owner insert"
  on public.meyawakening_seat_state for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_seat_state: owner update"
  on public.meyawakening_seat_state for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyawakening_seat_state: owner delete"
  on public.meyawakening_seat_state for delete
  to authenticated
  using ((select auth.uid()) = user_id);
