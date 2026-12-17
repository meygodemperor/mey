-- MeySaviour public aid ledger: donations -> deployment funding ->
-- expenditures. Append-only (no update/delete policies in the RLS file).
-- Guards: a donation can never be allocated past its amount, and a
-- deployment can never be spent past its funded total (trigger-checked).

create table public.meysaviour_donations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'DON-' || upper(substr(gen_random_uuid()::text, 1, 6)),
  donor_label text not null default '',
  amount_cents bigint not null check (amount_cents > 0),
  method text not null check (method in ('bank_receipt', 'cash', 'card', 'in_kind')),
  received_at timestamptz not null default now(),
  recorded_by uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index meysaviour_donations_received_idx on public.meysaviour_donations (received_at desc);

create table public.meysaviour_deployment_funding (
  id uuid primary key default gen_random_uuid(),
  deployment_id uuid not null references public.meysaviour_deployments (id) on delete cascade,
  donation_id uuid not null references public.meysaviour_donations (id) on delete cascade,
  allocated_cents bigint not null check (allocated_cents > 0),
  allocated_by uuid,
  allocated_at timestamptz not null default now(),
  unique (deployment_id, donation_id)
);

create table public.meysaviour_expenditures (
  id uuid primary key default gen_random_uuid(),
  deployment_id uuid not null references public.meysaviour_deployments (id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  category text not null check (category in ('fuel', 'food', 'medical', 'shelter', 'transport', 'equipment', 'fees', 'other')),
  description text not null default '',
  receipt_ref text not null default '',
  spent_at timestamptz not null default now(),
  recorded_by uuid,
  created_at timestamptz not null default now()
);
create index meysaviour_expenditures_deployment_idx on public.meysaviour_expenditures (deployment_id, spent_at desc);

create or replace function public.meysaviour_guard_funding()
returns trigger language plpgsql as $$
declare
  v_amount bigint; v_used bigint;
begin
  select amount_cents into v_amount from public.meysaviour_donations where id = new.donation_id;
  select coalesce(sum(allocated_cents), 0) into v_used
    from public.meysaviour_deployment_funding where donation_id = new.donation_id;
  if v_used + new.allocated_cents > v_amount then
    raise exception 'donation % over-allocated: % > %', new.donation_id, v_used + new.allocated_cents, v_amount;
  end if;
  return new;
end $$;

create or replace function public.meysaviour_guard_spend()
returns trigger language plpgsql as $$
declare
  v_funded bigint; v_spent bigint;
begin
  select coalesce(sum(allocated_cents), 0) into v_funded
    from public.meysaviour_deployment_funding where deployment_id = new.deployment_id;
  select coalesce(sum(amount_cents), 0) into v_spent
    from public.meysaviour_expenditures where deployment_id = new.deployment_id;
  if v_spent + new.amount_cents > v_funded then
    raise exception 'deployment % spend % exceeds funded %', new.deployment_id, v_spent + new.amount_cents, v_funded;
  end if;
  return new;
end $$;

create trigger meysaviour_guard_funding_trg
  before insert on public.meysaviour_deployment_funding
  for each row execute function public.meysaviour_guard_funding();
create trigger meysaviour_guard_spend_trg
  before insert on public.meysaviour_expenditures
  for each row execute function public.meysaviour_guard_spend();

alter table public.meysaviour_donations enable row level security;
alter table public.meysaviour_deployment_funding enable row level security;
alter table public.meysaviour_expenditures enable row level security;
