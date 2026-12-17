/**
 * Server-side reads for Server Components — session client (or anon for
 * public boards), RLS applies. Mutations never happen here; they go
 * through /api route handlers. Coverage, occupancy, stock levels and
 * ledger totals are all derived here from the append-only rows.
 */
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type {
  Candidate,
  Deployment,
  DeploymentRow,
  Donation,
  Expenditure,
  Funding,
  Incident,
  LedgerTotals,
  Profile,
  Review,
  Shelter,
  ShelterMovement,
  StockItem,
  StockMovement,
  Team,
} from "./board-types";

export async function requireSeatPage(): Promise<{
  client: SupabaseClient;
  profile: Profile;
}> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect("/login?next=/dashboard");
  const { data: profile } = await client
    .from("meysaviour_profiles")
    .select("user_id,role,display_name,home_base,team_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!profile) redirect("/login?next=/dashboard");
  return { client, profile: profile as Profile };
}

export async function loadIncidents(client: SupabaseClient): Promise<Incident[]> {
  const { data } = await client
    .from("meysaviour_incidents")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as Incident[];
}

export async function loadTeams(client: SupabaseClient): Promise<Team[]> {
  const { data } = await client.from("meysaviour_teams").select("*").order("name");
  return (data ?? []) as Team[];
}

export async function loadDeployments(client: SupabaseClient): Promise<Deployment[]> {
  const { data } = await client
    .from("meysaviour_deployments")
    .select("*")
    .order("deployed_at", { ascending: false });
  return (data ?? []) as Deployment[];
}

export async function loadDonations(client: SupabaseClient): Promise<Donation[]> {
  const { data } = await client
    .from("meysaviour_donations")
    .select("*")
    .order("received_at", { ascending: false });
  return (data ?? []) as Donation[];
}

export async function loadFunding(client: SupabaseClient): Promise<Funding[]> {
  const { data } = await client
    .from("meysaviour_deployment_funding")
    .select("*")
    .order("allocated_at", { ascending: false });
  return (data ?? []) as Funding[];
}

export async function loadExpenditures(client: SupabaseClient): Promise<Expenditure[]> {
  const { data } = await client
    .from("meysaviour_expenditures")
    .select("*")
    .order("spent_at", { ascending: false });
  return (data ?? []) as Expenditure[];
}

export async function loadShelterMovements(client: SupabaseClient): Promise<ShelterMovement[]> {
  const { data } = await client
    .from("meysaviour_shelter_movements")
    .select("*")
    .order("moved_at", { ascending: false });
  return (data ?? []) as ShelterMovement[];
}

export async function loadShelters(client: SupabaseClient): Promise<Shelter[]> {
  const [{ data: shelters }, movements] = await Promise.all([
    client.from("meysaviour_shelters").select("*").order("name"),
    loadShelterMovements(client),
  ]);
  const occupied = new Map<string, number>();
  for (const m of movements) {
    occupied.set(m.shelter_id, (occupied.get(m.shelter_id) ?? 0) + m.delta_beds);
  }
  return ((shelters ?? []) as Shelter[]).map((s) => ({
    ...s,
    occupied_beds: occupied.get(s.id) ?? 0,
  }));
}

export async function loadStockMovements(client: SupabaseClient): Promise<StockMovement[]> {
  const { data } = await client
    .from("meysaviour_stock_movements")
    .select("*")
    .order("moved_at", { ascending: false });
  return (data ?? []) as StockMovement[];
}

export async function loadStockItems(client: SupabaseClient): Promise<StockItem[]> {
  const [{ data: items }, movements] = await Promise.all([
    client.from("meysaviour_stock_items").select("*").order("name"),
    loadStockMovements(client),
  ]);
  const moved = new Map<string, number>();
  for (const m of movements) {
    moved.set(m.item_id, (moved.get(m.item_id) ?? 0) + Number(m.delta_qty));
  }
  return ((items ?? []) as StockItem[]).map((i) => ({
    ...i,
    opening_qty: Number(i.opening_qty),
    reorder_level: Number(i.reorder_level),
    on_hand: Number(i.opening_qty) + (moved.get(i.id) ?? 0),
  }));
}

export async function loadReviews(client: SupabaseClient): Promise<Review[]> {
  const { data } = await client
    .from("meysaviour_reviews")
    .select("*")
    .order("filed_at", { ascending: false });
  return (data ?? []) as Review[];
}

export async function loadCandidates(client: SupabaseClient): Promise<Candidate[]> {
  const { data } = await client
    .from("meysaviour_gdacs_candidates")
    .select("*")
    .order("event_at", { ascending: false, nullsFirst: false })
    .limit(60);
  return (data ?? []) as Candidate[];
}

/** Deployment rows with team/incident labels and money totals resolved. */
export function deploymentRows(
  deployments: Deployment[],
  teams: Team[],
  incidents: Incident[],
  funding: Funding[],
  expenditures: Expenditure[],
): DeploymentRow[] {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const incById = new Map(incidents.map((i) => [i.id, i]));
  const funded = new Map<string, number>();
  for (const f of funding) funded.set(f.deployment_id, (funded.get(f.deployment_id) ?? 0) + Number(f.allocated_cents));
  const spent = new Map<string, number>();
  for (const e of expenditures) spent.set(e.deployment_id, (spent.get(e.deployment_id) ?? 0) + Number(e.amount_cents));
  return deployments.map((d) => ({
    ...d,
    team_name: teamById.get(d.team_id)?.name ?? "Team",
    incident_code: incById.get(d.incident_id)?.code ?? "—",
    incident_title: incById.get(d.incident_id)?.title ?? "Incident",
    funded_cents: funded.get(d.id) ?? 0,
    spent_cents: spent.get(d.id) ?? 0,
  }));
}

export function ledgerTotals(
  donations: Donation[],
  funding: Funding[],
  expenditures: Expenditure[],
): LedgerTotals {
  const raised = donations.reduce((s, d) => s + Number(d.amount_cents), 0);
  const funded = funding.reduce((s, f) => s + Number(f.allocated_cents), 0);
  const spent = expenditures.reduce((s, e) => s + Number(e.amount_cents), 0);
  return {
    raised_cents: raised,
    funded_cents: funded,
    spent_cents: spent,
    unallocated_cents: raised - funded,
    in_field_cents: funded - spent,
  };
}

/** Live coverage for one incident: teams on the ground + total capacity. */
export function incidentCoverage(
  incidentId: string,
  deployments: Deployment[],
  teams: Team[],
): { live: number; capacity: number; team_names: string[] } {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const live = deployments.filter(
    (d) => d.incident_id === incidentId && (d.status === "enroute" || d.status === "onsite"),
  );
  return {
    live: live.length,
    capacity: live.reduce((s, d) => s + (teamById.get(d.team_id)?.capacity_people ?? 0), 0),
    team_names: live.map((d) => teamById.get(d.team_id)?.name ?? "Team"),
  };
}
