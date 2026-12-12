/**
 * Board view types — client-safe row shapes shared by server fetchers,
 * route handlers and client components. No server imports live here.
 * Field names mirror the meymultiverse_* tables exactly (snake_case as
 * PostgREST returns them), because synced-store mirrors hold server rows.
 */

export type MemberRole = "owner" | "editor" | "viewer";
export const ROLE_RANK: Record<MemberRole, number> = { viewer: 1, editor: 2, owner: 3 };
export type EntryKind = "character" | "place" | "faction" | "artefact" | "event" | "org";

export interface Tier {
  label: string;
  cost: number;
}

export interface CalendarMonth {
  name: string;
  days: number;
}
export interface CalendarEra {
  name: string;
  months: CalendarMonth[];
}
export interface CalendarDate {
  era: number;
  month: number;
  day: number;
}
export interface CalendarConfig {
  eras: CalendarEra[];
  today: CalendarDate;
}

export interface WorkspaceRow {
  id: string;
  name: string;
  points_pool: number;
  is_starter: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}
export interface MembershipRow {
  id: string;
  workspace_id: string;
  user_id: string | null;
  email: string;
  role: MemberRole;
  accepted: boolean;
  created_at: string;
  updated_at: string;
}
export interface EntryRow {
  id: string;
  workspace_id: string;
  kind: EntryKind;
  title: string;
  body: string;
  status: string;
  created_at: string;
  updated_at: string;
}
export interface CharacterRow {
  id: string;
  workspace_id: string;
  entry_id: string;
  alias: string;
  status_flag: string;
  died_era: number | null;
  died_month: number | null;
  died_day: number | null;
  notes: string;
  finished: boolean;
  created_at: string;
  updated_at: string;
}
export interface PowerRow {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
  provenance: string;
  tiers: Tier[];
  created_at: string;
  updated_at: string;
}
export interface GrantRow {
  id: string;
  workspace_id: string;
  character_id: string;
  power_id: string;
  tier_index: number;
  created_at: string;
  updated_at: string;
}
export interface RelationshipRow {
  id: string;
  workspace_id: string;
  from_entry_id: string | null;
  to_entry_id: string | null;
  label: string;
  created_at: string;
  updated_at: string;
}
export interface PlaneRow {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}
export interface PlaceRow {
  id: string;
  workspace_id: string;
  entry_id: string;
  plane_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface CalendarRow {
  id: string;
  workspace_id: string;
  config: CalendarConfig;
  created_at: string;
  updated_at: string;
}
export interface EventRow {
  id: string;
  workspace_id: string;
  entry_id: string;
  era_index: number;
  month_index: number;
  day: number;
  actor_entry_id: string | null;
  place_entry_id: string | null;
  depends_on_event_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface IssueRow {
  id: string;
  workspace_id: string;
  title: string;
  spine: string[];
  created_at: string;
  updated_at: string;
}
export interface CardRow {
  id: string;
  workspace_id: string;
  character_id: string;
  issue_id: string | null;
  status: string;
  rendered_character_updated_at: string | null;
  storage_path: string;
  created_at: string;
  updated_at: string;
}
export interface JobRow {
  id: string;
  workspace_id: string;
  kind: "card_png" | "issue_pdf" | "bible_zip";
  params: Record<string, unknown>;
  status: string;
  result_path: string;
  error: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
export interface FindingRow {
  id: string;
  workspace_id: string;
  rule: string;
  message: string;
  entity_id: string | null;
  run_at: string;
  created_at: string;
  updated_at: string;
}
export interface ActivityRow {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  actor_email: string;
  verb: string;
  entity: string;
  created_at: string;
  updated_at: string;
}

/** Store alias → table, shared by the flush push handler and routes. */
export const STORE_TABLES = {
  workspaces: "meymultiverse_workspaces",
  memberships: "meymultiverse_memberships",
  entries: "meymultiverse_entries",
  characters: "meymultiverse_characters",
  powers: "meymultiverse_powers",
  grants: "meymultiverse_grants",
  relationships: "meymultiverse_relationships",
  planes: "meymultiverse_planes",
  places: "meymultiverse_places",
  calendar: "meymultiverse_calendar",
  events: "meymultiverse_events",
  issues: "meymultiverse_issues",
} as const;
export type StoreName = keyof typeof STORE_TABLES;
