/**
 * Board view types — client-safe shapes shared by server fetchers, API
 * routes and client components. No server imports live here (importing a
 * server-data module from a client component drags next/headers into the
 * browser bundle).
 */

export type ProfileRole = "researcher" | "reviewer";

export interface Profile {
  id: string;
  role: ProfileRole;
  display_name: string;
}

export type WorldKind = "catalogue" | "user";

export interface World {
  id: string;
  slug: string;
  name: string;
  kind: WorldKind;
  designation: string | null;
  class: string | null;
  diameter_km: number | null;
  density_g_cm3: number | null;
  abs_mag_h: number | null;
  albedo: number | null;
  rotation_h: number | null;
  orbit_period_d: number | null;
  semimajor_au: number | null;
  eccentricity: number | null;
  inclination_deg: number | null;
  source: string;
  source_fetched_on: string | null;
  source_ref: string | null;
  owner_id: string | null;
  notes: string;
}

export type PartKind =
  | "structure"
  | "propulsion"
  | "power"
  | "compute"
  | "refinery"
  | "fabricator"
  | "sensor"
  | "comms";

export const PART_KINDS: PartKind[] = [
  "structure",
  "propulsion",
  "power",
  "compute",
  "refinery",
  "fabricator",
  "sensor",
  "comms",
];

export interface Part {
  id: string;
  owner_id: string;
  name: string;
  kind: PartKind;
  mass_kg: number;
  power_w: number;
  compute_gflops: number;
  cost_units: number;
  notes: string;
}

export type DesignStatus = "draft" | "review";

export interface Design {
  id: string;
  owner_id: string;
  name: string;
  revision: number;
  parent_id: string | null;
  status: DesignStatus;
  summary: string;
  updated_at: string;
}

export interface DesignPart {
  id: string;
  design_id: string;
  part_id: string;
  qty: number;
}

/** Derived design budgets — always computed from the parts list, never typed. */
export interface Budgets {
  mass_kg: number;
  power_generated_w: number;
  power_draw_w: number;
  power_margin_w: number;
  compute_gflops: number;
  cost_units: number;
  counts: Record<PartKind, number>;
  part_count: number;
}

export type MissionStatus = "planning" | "ready" | "archived";

export interface Mission {
  id: string;
  owner_id: string;
  name: string;
  design_id: string;
  world_id: string;
  status: MissionStatus;
  notes: string;
}

export type PhaseKind = "transit" | "anchor" | "mine" | "refine" | "replicate" | "seed";

export const PHASE_KINDS: PhaseKind[] = ["transit", "anchor", "mine", "refine", "replicate", "seed"];

export interface MissionPhase {
  id: string;
  mission_id: string;
  seq: number;
  phase: PhaseKind;
  label: string;
  duration_ticks: number;
  notes: string;
}

export interface ReadinessCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export interface SimulationInputs {
  tick_no: number;
  budgets: Budgets;
  world_name: string;
  world_diameter_km: number | null;
  world_density_g_cm3: number | null;
  world_semimajor_au: number | null;
  phase_plan: { phase: PhaseKind; duration_ticks: number }[];
}

export interface SimulationOutputs {
  tick_no: number;
  phase: PhaseKind | "complete";
  mined_kg: number;
  refined_metal_kg: number;
  fabricated_kg: number;
  build_fraction: number;
  mission_progress: number;
  power_margin_w: number;
  throttle: number;
  metal_fraction: number;
  density_assumed: boolean;
  warnings: string[];
  inputs_hash: string;
}

export interface Simulation {
  id: string;
  mission_id: string | null;
  design_id: string;
  world_id: string;
  tick_no: number;
  run_key: string;
  inputs: SimulationInputs;
  outputs: SimulationOutputs;
  created_at: string;
}

export type ResearchTag = "note" | "finding" | "design" | "simulation" | "world" | "question";

export const RESEARCH_TAGS: ResearchTag[] = ["note", "finding", "design", "simulation", "world", "question"];

export interface ResearchEntry {
  id: string;
  author_id: string;
  author_name: string;
  title: string;
  body: string;
  tag: ResearchTag;
  created_at: string;
}
