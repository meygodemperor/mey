-- MeySaviour RLS + realtime. Public read: incidents, teams, deployments,
-- ledger (donations under donor aliases only), shelters/stock, reviews.
-- Writes run through /api routes with the caller's session; append-only
-- tables get no update/delete policies at all.

create policy "profiles read for seats"
  on public.meysaviour_profiles for select to authenticated using (true);
create policy "profiles insert own"
  on public.meysaviour_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "profiles update own"
  on public.meysaviour_profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "incidents public read"
  on public.meysaviour_incidents for select to anon, authenticated using (true);
create policy "incidents public report insert"
  on public.meysaviour_incidents for insert to anon
  with check (status = 'reported' and source = 'public');
create policy "incidents seat insert"
  on public.meysaviour_incidents for insert to authenticated with check (true);
create policy "incidents coordinator update"
  on public.meysaviour_incidents for update to authenticated
  using (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'))
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));

create policy "candidates coordinator read"
  on public.meysaviour_gdacs_candidates for select to authenticated
  using (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));
create policy "candidates coordinator write"
  on public.meysaviour_gdacs_candidates for insert to authenticated
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));
create policy "candidates coordinator update"
  on public.meysaviour_gdacs_candidates for update to authenticated
  using (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'))
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));

create policy "teams public read"
  on public.meysaviour_teams for select to anon, authenticated using (true);
create policy "teams coordinator insert"
  on public.meysaviour_teams for insert to authenticated
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));
create policy "teams seat update"
  on public.meysaviour_teams for update to authenticated
  using (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid())
      and (p.role = 'coordinator' or p.team_id = public.meysaviour_teams.id)))
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid())
      and (p.role = 'coordinator' or p.team_id = public.meysaviour_teams.id)));

create policy "deployments public read"
  on public.meysaviour_deployments for select to anon, authenticated using (true);
create policy "deployments coordinator insert"
  on public.meysaviour_deployments for insert to authenticated
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));
create policy "deployments seat update"
  on public.meysaviour_deployments for update to authenticated using (true)
  with check (true);

create policy "donations public read"
  on public.meysaviour_donations for select to anon, authenticated using (true);
create policy "donations coordinator insert"
  on public.meysaviour_donations for insert to authenticated
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));

create policy "funding public read"
  on public.meysaviour_deployment_funding for select to anon, authenticated using (true);
create policy "funding coordinator insert"
  on public.meysaviour_deployment_funding for insert to authenticated
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));

create policy "expenditures public read"
  on public.meysaviour_expenditures for select to anon, authenticated using (true);
create policy "expenditures seat insert"
  on public.meysaviour_expenditures for insert to authenticated with check (true);

create policy "shelters public read"
  on public.meysaviour_shelters for select to anon, authenticated using (true);
create policy "shelters coordinator write"
  on public.meysaviour_shelters for all to authenticated
  using (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'))
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));

create policy "shelter movements public read"
  on public.meysaviour_shelter_movements for select to anon, authenticated using (true);
create policy "shelter movements seat insert"
  on public.meysaviour_shelter_movements for insert to authenticated with check (true);

create policy "stock items public read"
  on public.meysaviour_stock_items for select to anon, authenticated using (true);
create policy "stock items coordinator write"
  on public.meysaviour_stock_items for all to authenticated
  using (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'))
  with check (exists (select 1 from public.meysaviour_profiles p
    where p.user_id = (select auth.uid()) and p.role = 'coordinator'));

create policy "stock movements public read"
  on public.meysaviour_stock_movements for select to anon, authenticated using (true);
create policy "stock movements seat insert"
  on public.meysaviour_stock_movements for insert to authenticated with check (true);

create policy "reviews public read"
  on public.meysaviour_reviews for select to anon, authenticated using (true);
create policy "reviews seat insert"
  on public.meysaviour_reviews for insert to authenticated with check (true);

-- Per-deployment ledger totals (security-invoker: caller RLS still applies).
create view public.meysaviour_deployment_totals
  with (security_invoker = true) as
select d.id as deployment_id,
  d.team_id, d.incident_id, d.status,
  coalesce((select sum(f.allocated_cents) from public.meysaviour_deployment_funding f where f.deployment_id = d.id), 0) as funded_cents,
  coalesce((select sum(e.amount_cents) from public.meysaviour_expenditures e where e.deployment_id = d.id), 0) as spent_cents
from public.meysaviour_deployments d;
alter view public.meysaviour_deployment_totals set (security_invoker = true);

do $$
begin
  alter publication supabase_realtime add table public.meysaviour_incidents;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.meysaviour_deployments;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.meysaviour_teams;
exception when duplicate_object then null;
end $$;
