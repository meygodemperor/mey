-- MeyHero deeds + attestations + the append-only Hero Points ledger.
-- A deed verifies ONLY at quorum of distinct neighbour attestations
-- (unique deed+hero pair; the author can never attest their own deed —
-- enforced in the route handler + the attestations FK shape). At quorum
-- the route handler flips status to verified and mints ONE ledger row:
-- unique(deed_id) on mint rows makes a replayed quorum harmless.
-- No follower table, no follow counts anywhere — rank derives from SUM.

create table if not exists public.meyhero_deeds (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.meyhero_profiles (id) on delete cascade,
  title text not null,
  body text not null default '',
  place text not null default '',
  tags text[] not null default '{}',
  photo_url text,
  photo_credit text not null default '',
  photo_source text not null default 'commons' check (photo_source in ('commons', 'upload')),
  commons_query text not null default '',
  hp_proposed int not null default 30 check (hp_proposed between 5 and 150),
  quorum int not null default 10 check (quorum between 1 and 99),
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'rejected')),
  verified_at timestamptz,
  client_op_id uuid unique,
  created_at timestamptz not null default now()
);

create index if not exists meyhero_deeds_created_idx
  on public.meyhero_deeds (created_at desc);
create index if not exists meyhero_deeds_author_idx
  on public.meyhero_deeds (author_id, created_at desc);
create index if not exists meyhero_deeds_status_idx
  on public.meyhero_deeds (status, created_at desc);

create table if not exists public.meyhero_attestations (
  id uuid primary key default gen_random_uuid(),
  deed_id uuid not null references public.meyhero_deeds (id) on delete cascade,
  hero_id uuid not null references public.meyhero_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (deed_id, hero_id)
);

create index if not exists meyhero_attestations_deed_idx
  on public.meyhero_attestations (deed_id);

create table if not exists public.meyhero_ledger (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.meyhero_profiles (id) on delete cascade,
  deed_id uuid references public.meyhero_deeds (id) on delete set null,
  kind text not null check (kind in ('mint', 'adjust')),
  points int not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Mint-once per deed: a second mint for the same deed is a constraint
-- violation the route handler treats as already-minted (idempotent).
create unique index if not exists meyhero_ledger_mint_once_idx
  on public.meyhero_ledger (deed_id)
  where kind = 'mint' and deed_id is not null;

create index if not exists meyhero_ledger_hero_idx
  on public.meyhero_ledger (hero_id, created_at desc);
