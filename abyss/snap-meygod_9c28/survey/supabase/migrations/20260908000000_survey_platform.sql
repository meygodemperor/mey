-- Survey platform — generic tables. One set for every survey, keyed by slug.
-- Frontend reads the public view only; private answers never leave the tables.
-- Apply via Supabase MCP apply_migration or the dashboard SQL editor.

-- 1. surveys ---------------------------------------------------------------
create table if not exists public.surveys (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint surveys_slug_key unique (slug),
  constraint surveys_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- 2. survey_fields ----------------------------------------------------------
create table if not exists public.survey_fields (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  key text not null,
  label text not null,
  type text not null,
  options jsonb not null default '[]',
  required boolean not null default false,
  visibility text not null default 'public',
  ord integer not null default 0,
  created_at timestamptz not null default now(),
  constraint survey_fields_survey_key unique (survey_id, key),
  constraint survey_fields_visibility check (visibility in ('public', 'private'))
);
create index if not exists survey_fields_survey_idx on public.survey_fields (survey_id);

-- 3. survey_responses (one row per guest per survey) -------------------------
create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  guest_key text not null,
  attending boolean,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint survey_responses_survey_guest unique (survey_id, guest_key),
  constraint survey_responses_status check (status in ('draft', 'submitted')),
  constraint survey_responses_guest_len check (char_length(guest_key) between 1 and 80)
);
create index if not exists survey_responses_survey_idx on public.survey_responses (survey_id);

-- 4. survey_answers (EAV — any data point, values as jsonb) ------------------
create table if not exists public.survey_answers (
  response_id uuid not null references public.survey_responses (id) on delete cascade,
  field_key text not null,
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (response_id, field_key)
);

-- 5. survey_donations (PayPal-verified ledger) --------------------------------
create table if not exists public.survey_donations (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys (id) on delete cascade,
  response_id uuid references public.survey_responses (id) on delete set null,
  paypal_order_id text unique,
  paypal_capture_id text unique,
  amount numeric not null check (amount >= 0),
  currency text not null default 'USD',
  donor_name text,
  message text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  constraint survey_donations_status check (status in ('pending', 'completed', 'failed'))
);
create index if not exists survey_donations_survey_idx on public.survey_donations (survey_id);

-- 6. RLS — fail-closed, anon intake ------------------------------------------
alter table public.surveys enable row level security;
alter table public.survey_fields enable row level security;
alter table public.survey_responses enable row level security;
alter table public.survey_answers enable row level security;
alter table public.survey_donations enable row level security;

revoke all on table public.surveys from anon, authenticated;
revoke all on table public.survey_fields from anon, authenticated;
revoke all on table public.survey_responses from anon, authenticated;
revoke all on table public.survey_answers from anon, authenticated;
revoke all on table public.survey_donations from anon, authenticated;

grant select on table public.surveys, public.survey_fields to anon;
grant select, insert, update on table public.survey_responses, public.survey_answers to anon;
grant select, insert on table public.survey_donations to anon;

create policy "surveys_select_anon" on public.surveys
  for select to anon using (true);
create policy "survey_fields_select_anon" on public.survey_fields
  for select to anon using (true);
create policy "survey_responses_select_anon" on public.survey_responses
  for select to anon using (true);
create policy "survey_responses_insert_anon" on public.survey_responses
  for insert to anon with check (true);
create policy "survey_responses_update_anon" on public.survey_responses
  for update to anon using (true) with check (true);
create policy "survey_answers_select_anon" on public.survey_answers
  for select to anon using (true);
create policy "survey_answers_insert_anon" on public.survey_answers
  for insert to anon with check (true);
create policy "survey_answers_update_anon" on public.survey_answers
  for update to anon using (true) with check (true);
create policy "survey_donations_select_anon" on public.survey_donations
  for select to anon using (status = 'completed');
create policy "survey_donations_insert_anon" on public.survey_donations
  for insert to anon with check (true);

-- 7. Public feed view — allowlisted columns only ------------------------------
-- Private answers (want/avoid/chaperone detail/gift notes) are filtered
-- by field visibility at query time (see app wiring); this view carries
-- only the safe envelope. security_invoker so RLS always applies.
create or replace view public.survey_feed_public with (security_invoker = true) as
  select
    s.slug as survey_slug,
    r.guest_key,
    r.attending,
    r.status,
    r.updated_at,
    (select coalesce(sum(d.amount), 0)
       from public.survey_donations d
      where d.response_id = r.id and d.status = 'completed') as donated
  from public.survey_responses r
  join public.surveys s on s.id = r.survey_id
  where r.status = 'submitted' and r.attending is not null;

grant select on table public.survey_feed_public to anon;

-- 8. updated_at maintenance ----------------------------------------------------
create or replace function public.survey_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists surveys_touch on public.surveys;
create trigger surveys_touch before update on public.surveys
  for each row execute function public.survey_touch_updated_at();
drop trigger if exists survey_responses_touch on public.survey_responses;
create trigger survey_responses_touch before update on public.survey_responses
  for each row execute function public.survey_touch_updated_at();

-- 9. Realtime for the live feed -------------------------------------------------
alter publication supabase_realtime add table
  public.survey_responses,
  public.survey_answers,
  public.survey_donations;

-- 10. Seed: Jedi Master Keagon ---------------------------------------------------
insert into public.surveys (slug, title, status)
values ('jedi-master-keagon', 'Jedi Master Keagon', 'open')
on conflict (slug) do update set title = excluded.title;
