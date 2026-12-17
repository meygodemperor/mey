-- meygateway_interest_signups: founding-pool interest capture for the
-- MeyGateway app (meygateway.meyempire.com). One row per signup:
-- contact email, the enterprise eye they picked (or null = whole pool),
-- an amount band, and an optional note. The pool itself lives in the
-- founder's PayPal flow; this table only records intent.
--
-- RLS: enabled + forced. Anon may INSERT only (no select/update/delete
-- policies, so the public can never read signups back). The owner reads
-- via the service role (bypasses RLS) or the Supabase dashboard.

create table public.meygateway_interest_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 254 and email like '%@%'),
  enterprise text check (
    enterprise is null or enterprise in (
      'fire','earth','water','air','sun','sky','abyss','shadow','cross','lightning','tree','wheel'
    )
  ),
  amount_band text not null check (
    amount_band in ('under_100','100_1000','1000_10000','10000_100000','over_100000')
  ),
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

alter table public.meygateway_interest_signups enable row level security;
alter table public.meygateway_interest_signups force row level security;

create policy meygateway_interest_signups_anon_insert
  on public.meygateway_interest_signups
  for insert
  to anon
  with check (true);
