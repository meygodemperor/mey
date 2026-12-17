-- meycitadel guest content: offline-first journal entries (client_id
-- dedupes the sync flush) and house announcements for the Call seat.
-- FK order: profiles/sanctuaries <- journal/announcements.
create table if not exists public.meycitadel_journal_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.meycitadel_profiles (id) on delete cascade,
  client_id uuid not null,
  title text not null default '',
  body text not null default '',
  mood text not null default '',
  entry_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, client_id)
);

create index if not exists meycitadel_journal_profile_idx
  on public.meycitadel_journal_entries (profile_id, entry_on desc);

create table if not exists public.meycitadel_announcements (
  id uuid primary key default gen_random_uuid(),
  sanctuary_id uuid not null references public.meycitadel_sanctuaries (id) on delete cascade,
  author_id uuid references public.meycitadel_profiles (id) on delete set null,
  title text not null,
  body text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists meycitadel_announcements_sanctuary_idx
  on public.meycitadel_announcements (sanctuary_id, pinned desc, created_at desc);
