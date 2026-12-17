-- MeyFoundry catalogue items: gadgets, suits, armour, tools and props
-- the factory can build. specs is a display bag (power, weight, cover,
-- materials words) — prices and counts derive elsewhere (orders/ledger),
-- never duplicated here. photo_source says where the photo truthfully
-- came from: 'upload' = user upload bucket, 'commons' = Wikimedia
-- Commons illustration (credit in photo_credit, query kept for audit),
-- 'none' = no photo yet (the card renders a spec plate instead).

create table if not exists public.meyfoundry_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  name text not null,
  kind text not null default 'gadget'
    check (kind in ('suit', 'gadget', 'armor', 'tool', 'prop')),
  description text not null default '',
  specs jsonb not null default '{}'::jsonb,
  price_cents integer not null default 0 check (price_cents >= 0),
  photo_url text,
  photo_source text not null default 'none'
    check (photo_source in ('upload', 'commons', 'none')),
  photo_credit text not null default '',
  commons_query text not null default '',
  active boolean not null default true,
  created_by uuid references public.meyfoundry_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists meyfoundry_items_kind_idx
  on public.meyfoundry_items (kind, name);
