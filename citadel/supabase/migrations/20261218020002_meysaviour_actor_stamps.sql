-- MeySaviour actor stamps: every seat-created ledger/ops row names the
-- profile that recorded it (FK + NOT NULL). Seeded rows backfill to the
-- keeper coordinator profile. Incidents.reported_by keeps NULL only for
-- anonymous public reports (reporter_label carries the name instead).

do $$
declare keeper constant uuid := 'd15ad15a-d15a-415a-815a-d15ad15ad15a';
begin
  update public.meysaviour_donations set recorded_by = keeper where recorded_by is null;
  update public.meysaviour_deployment_funding set allocated_by = keeper where allocated_by is null;
  update public.meysaviour_expenditures set recorded_by = keeper where recorded_by is null;
  update public.meysaviour_shelter_movements set recorded_by = keeper where recorded_by is null;
  update public.meysaviour_stock_movements set recorded_by = keeper where recorded_by is null;
  update public.meysaviour_deployments set created_by = keeper where created_by is null;
  update public.meysaviour_reviews set author_user_id = keeper where author_user_id is null;
end $$;

alter table public.meysaviour_donations
  add constraint meysaviour_donations_actor_fk
  foreign key (recorded_by) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_deployment_funding
  add constraint meysaviour_funding_actor_fk
  foreign key (allocated_by) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_expenditures
  add constraint meysaviour_expenditures_actor_fk
  foreign key (recorded_by) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_shelter_movements
  add constraint meysaviour_shelter_movements_actor_fk
  foreign key (recorded_by) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_stock_movements
  add constraint meysaviour_stock_movements_actor_fk
  foreign key (recorded_by) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_deployments
  add constraint meysaviour_deployments_actor_fk
  foreign key (created_by) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_reviews
  add constraint meysaviour_reviews_actor_fk
  foreign key (author_user_id) references public.meysaviour_profiles (user_id) on delete restrict;
alter table public.meysaviour_incidents
  add constraint meysaviour_incidents_reporter_fk
  foreign key (reported_by) references public.meysaviour_profiles (user_id) on delete set null;

alter table public.meysaviour_donations alter column recorded_by set not null;
alter table public.meysaviour_deployment_funding alter column allocated_by set not null;
alter table public.meysaviour_expenditures alter column recorded_by set not null;
alter table public.meysaviour_shelter_movements alter column recorded_by set not null;
alter table public.meysaviour_stock_movements alter column recorded_by set not null;
alter table public.meysaviour_deployments alter column created_by set not null;
alter table public.meysaviour_reviews alter column author_user_id set not null;
