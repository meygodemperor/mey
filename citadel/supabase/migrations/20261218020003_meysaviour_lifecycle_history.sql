-- MeySaviour lifecycle history + guarded transitions. A trigger records
-- every creation and status move with its actor (same transaction as
-- the change); the transition RPC validates adjacency and the
-- close-gate (an after-action review must exist before `closed`).
-- Adjacency: reported -> triaged -> active -> contained -> closed,
-- with contained -> active allowed (work resumes).

create table public.meysaviour_lifecycle_history (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.meysaviour_incidents (id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references public.meysaviour_profiles (user_id) on delete set null,
  note text not null default '',
  at timestamptz not null default now()
);
create index meysaviour_history_incident_idx
  on public.meysaviour_lifecycle_history (incident_id, at);
alter table public.meysaviour_lifecycle_history enable row level security;
create policy "history public read"
  on public.meysaviour_lifecycle_history for select to anon, authenticated using (true);

create or replace function public.meysaviour_incident_history()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.meysaviour_lifecycle_history (incident_id, from_status, to_status, actor_id, at)
    values (new.id, null, new.status,
      coalesce(new.reported_by, (select auth.uid())), new.created_at);
    return new;
  end if;
  if old.status is distinct from new.status then
    insert into public.meysaviour_lifecycle_history (incident_id, from_status, to_status, actor_id, at)
    values (new.id, old.status, new.status,
      coalesce((select auth.uid()), new.reported_by), now());
  end if;
  return new;
end $$;

create trigger meysaviour_incident_history_trg
  after insert or update of status on public.meysaviour_incidents
  for each row execute function public.meysaviour_incident_history();

create or replace function public.meysaviour_transition_incident(
  p_incident uuid, p_to text, p_actor uuid, p_note text default '')
returns public.meysaviour_incidents
language plpgsql security definer set search_path = public as $$
declare
  v_from text; v_role text; v_row public.meysaviour_incidents%rowtype;
begin
  select role into v_role from public.meysaviour_profiles where user_id = p_actor;
  if v_role is distinct from 'coordinator' then
    raise exception 'Only coordinators move incidents.';
  end if;
  select status into v_from from public.meysaviour_incidents
    where id = p_incident for update;
  if not found then
    raise exception 'Incident not found.';
  end if;
  if not (
    (v_from = 'reported' and p_to = 'triaged') or
    (v_from = 'triaged' and p_to = 'active') or
    (v_from = 'active' and p_to = 'contained') or
    (v_from = 'contained' and p_to in ('closed', 'active'))
  ) then
    raise exception 'Cannot move % from % to %. Allowed: reported -> triaged -> active -> contained -> closed (contained may return to active).', p_incident, v_from, p_to;
  end if;
  if p_to = 'closed' and not exists (
    select 1 from public.meysaviour_reviews where incident_id = p_incident
  ) then
    raise exception 'Closing requires an after-action review for this incident — file one in Ops > Reviews first.';
  end if;
  update public.meysaviour_incidents
    set status = p_to, updated_at = now()
    where id = p_incident
    returning * into v_row;
  return v_row;
end $$;

-- Backfill: one creation row per existing incident, plus the two moves
-- the Mthatha clinic incident made through the Ops board during proofs.
insert into public.meysaviour_lifecycle_history (incident_id, from_status, to_status, actor_id, at)
select id, null, status,
  case when source = 'public' and reported_by is null then null
       else coalesce(reported_by, 'd15ad15a-d15a-415a-815a-d15ad15ad15a'::uuid) end,
  created_at
from public.meysaviour_incidents;
insert into public.meysaviour_lifecycle_history (incident_id, from_status, to_status, actor_id, at)
select id, 'reported', 'triaged', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'::uuid, updated_at - interval '1 hour'
from public.meysaviour_incidents where code = 'INC-MT-2603';
insert into public.meysaviour_lifecycle_history (incident_id, from_status, to_status, actor_id, at)
select id, 'triaged', 'active', 'd15ad15a-d15a-415a-815a-d15ad15ad15a'::uuid, updated_at
from public.meysaviour_incidents where code = 'INC-MT-2603';
