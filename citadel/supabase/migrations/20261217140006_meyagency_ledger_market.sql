-- MeyAgency market: stakes, the append-only points ledger, settlements.
-- Points are in-app only (faucet grant on signup, escrowed on stake,
-- paid out at settlement, minted on quest completion). The ledger is
-- append-only for everyone: rows are never updated or deleted, balances
-- are SUM(points) per profile. Mint-once / payout-once partial unique
-- indexes make a replayed settlement harmless (second pay = violation
-- the settle RPC treats as already-settled).

create table if not exists public.meyagency_stakes (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.meyagency_quests (id) on delete cascade,
  profile_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  side text not null check (side in ('completed', 'failed')),
  points int not null check (points between 1 and 100000),
  status text not null default 'escrowed'
    check (status in ('escrowed', 'won', 'lost', 'refunded')),
  client_op_id uuid unique,
  created_at timestamptz not null default now(),
  unique (quest_id, profile_id)
);

create index if not exists meyagency_stakes_quest_idx
  on public.meyagency_stakes (quest_id, side);
create index if not exists meyagency_stakes_profile_idx
  on public.meyagency_stakes (profile_id, created_at desc);

create table if not exists public.meyagency_settlements (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null unique references public.meyagency_quests (id) on delete cascade,
  outcome text not null check (outcome in ('completed', 'failed')),
  settled_by uuid references public.meyagency_profiles (id) on delete set null,
  pool_total int not null default 0,
  winners_pool int not null default 0,
  payout_total int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.meyagency_ledger (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  kind text not null check (kind in ('grant', 'stake', 'payout', 'refund', 'mint', 'adjust')),
  points int not null,
  quest_id uuid references public.meyagency_quests (id) on delete set null,
  stake_id uuid references public.meyagency_stakes (id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Faucet grant lands exactly once per profile.
create unique index if not exists meyagency_ledger_grant_once_idx
  on public.meyagency_ledger (profile_id) where kind = 'grant';
-- A stake pays out (or refunds) exactly once.
create unique index if not exists meyagency_ledger_payout_once_idx
  on public.meyagency_ledger (stake_id) where kind in ('payout', 'refund');
-- A quest reward mints exactly once.
create unique index if not exists meyagency_ledger_mint_once_idx
  on public.meyagency_ledger (quest_id) where kind = 'mint' and quest_id is not null;

create index if not exists meyagency_ledger_profile_idx
  on public.meyagency_ledger (profile_id, created_at desc);
