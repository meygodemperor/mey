/**
 * Board view types — client-safe shapes shared by the server data
 * fetchers and client components. No server imports live here.
 */

export type IncidentStatus = "reported" | "triaged" | "active" | "contained" | "closed";
export type IncidentKind = "flood" | "storm" | "fire" | "earthquake" | "medical" | "shelter" | "heat" | "other";
export type Availability = "available" | "deployed" | "standby" | "rest";
export type DeploymentStatus = "enroute" | "onsite" | "complete" | "cancelled";
export type SeatRole = "coordinator" | "responder";
/** Where a row came from: live operations, seeded founding data, or a build probe. */
export type OriginKind = "live" | "seeded" | "probe";

export interface Profile {
  user_id: string;
  role: SeatRole;
  display_name: string;
  home_base: string;
  team_id: string | null;
}

export interface Incident {
  id: string;
  code: string;
  title: string;
  kind: IncidentKind;
  status: IncidentStatus;
  severity: number;
  area_name: string;
  lat: number | null;
  lng: number | null;
  summary: string;
  needs_summary: string;
  people_affected: number;
  source: "public" | "coordinator" | "gdacs";
  source_ref: string;
  reporter_label: string;
  origin: OriginKind;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  base_area: string;
  skills: string[];
  availability: Availability;
  capacity_people: number;
  lead_name: string;
  notes: string;
}

export interface Deployment {
  id: string;
  team_id: string;
  incident_id: string;
  role_label: string;
  status: DeploymentStatus;
  deployed_at: string;
  returns_at: string | null;
}

export interface Donation {
  id: string;
  reference: string;
  donor_label: string;
  amount_cents: number;
  method: "bank_receipt" | "cash" | "card" | "in_kind";
  received_at: string;
  note: string;
  origin: OriginKind;
}

export interface Funding {
  id: string;
  deployment_id: string;
  donation_id: string;
  allocated_cents: number;
  allocated_at: string;
}

export interface Expenditure {
  id: string;
  deployment_id: string;
  amount_cents: number;
  category: "fuel" | "food" | "medical" | "shelter" | "transport" | "equipment" | "fees" | "other";
  description: string;
  receipt_ref: string;
  spent_at: string;
}

export interface Shelter {
  id: string;
  name: string;
  area_name: string;
  capacity_beds: number;
  facilities: string;
  contact_label: string;
  occupied_beds: number;
}

export interface ShelterMovement {
  id: string;
  shelter_id: string;
  delta_beds: number;
  reason: string;
  moved_at: string;
}

export interface StockItem {
  id: string;
  name: string;
  unit: string;
  opening_qty: number;
  reorder_level: number;
  on_hand: number;
}

export interface StockMovement {
  id: string;
  item_id: string;
  shelter_id: string | null;
  delta_qty: number;
  reason: string;
  moved_at: string;
}

export interface Review {
  id: string;
  incident_id: string;
  author_label: string;
  effectiveness: number;
  summary: string;
  lessons: string;
  filed_at: string;
}

export interface Candidate {
  id: string;
  guid: string;
  event_type: string;
  alert_level: string;
  title: string;
  description: string;
  area_name: string;
  lat: number | null;
  lng: number | null;
  country: string;
  event_at: string | null;
  link: string;
  status: "pending" | "accepted" | "rejected";
  accepted_incident_id: string | null;
}

/** One deployment with its money trail and labels resolved. */
export interface DeploymentRow extends Deployment {
  team_name: string;
  incident_code: string;
  incident_title: string;
  funded_cents: number;
  spent_cents: number;
}

export interface LedgerTotals {
  raised_cents: number;
  funded_cents: number;
  spent_cents: number;
  unallocated_cents: number;
  in_field_cents: number;
}

export const INCIDENT_STATUSES: IncidentStatus[] = ["reported", "triaged", "active", "contained", "closed"];
export const NEXT_STATUS: Record<IncidentStatus, IncidentStatus | null> = {
  reported: "triaged",
  triaged: "active",
  active: "contained",
  contained: "closed",
  closed: null,
};
