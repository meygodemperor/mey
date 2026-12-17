/**
 * MeyAgency row + view shapes — client-safe (no server imports), shared
 * by server-data fetchers and client components. Points are in-app
 * only: balances always derive from meyagency_ledger sums.
 */

export interface ProfileRow {
  id: string;
  user_id: string | null;
  slug: string;
  handle: string;
  display_name: string;
  city: string;
  kind: "founder" | "hero";
  bio: string;
  created_at: string;
}

export interface SeasonRow {
  id: string;
  name: string;
  starts_at: string;
  ends_at: string | null;
  active: boolean;
  created_at: string;
}

export interface WorldRow {
  id: string;
  owner_id: string;
  name: string;
  tagline: string;
  description: string;
  commons_query: string;
  cover_url: string | null;
  cover_credit: string;
  status: "draft" | "live";
  created_at: string;
}

export interface WorldView extends WorldRow {
  owner: ProfileRow;
  questCount: number;
  photo: { url: string; credit: string } | null;
}

export type QuestStatus = "open" | "in_play" | "completed" | "failed" | "cancelled";

export interface QuestRow {
  id: string;
  world_id: string;
  owner_id: string;
  title: string;
  brief: string;
  place: string;
  lat: number | null;
  lng: number | null;
  reward_points: number;
  status: QuestStatus;
  outcome: "completed" | "failed" | null;
  deadline_at: string | null;
  commons_query: string;
  cover_url: string | null;
  cover_credit: string;
  client_op_id: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface ObjectiveRow {
  id: string;
  quest_id: string;
  label: string;
  sort: number;
  created_at: string;
}

export interface PoolView {
  questId: string;
  poolTotal: number;
  completedPool: number;
  failedPool: number;
  completedPct: number | null;
  failedPct: number | null;
  stakeCount: number;
}

export interface SettlementRow {
  id: string;
  quest_id: string;
  outcome: "completed" | "failed";
  settled_by: string | null;
  pool_total: number;
  winners_pool: number;
  payout_total: number;
  created_at: string;
}

export interface QuestView extends QuestRow {
  worldName: string;
  owner: ProfileRow;
  objectives: ObjectiveRow[];
  pool: PoolView;
  settlement: SettlementRow | null;
  photo: { url: string; credit: string } | null;
  acceptanceCount: number;
}

export interface AcceptanceRow {
  id: string;
  quest_id: string;
  hero_id: string;
  status: "active" | "submitted" | "completed" | "failed" | "dropped";
  progress_note: string;
  submitted_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface AttestationRow {
  id: string;
  acceptance_id: string;
  attester_id: string;
  kind: "owner" | "participant";
  created_at: string;
}

export interface AcceptanceView extends AcceptanceRow {
  quest: QuestView;
  hero: ProfileRow;
  checkedObjectiveIds: string[];
  attestations: AttestationRow[];
  attestKinds: Array<"owner" | "participant">;
}

export interface StakeRow {
  id: string;
  quest_id: string;
  profile_id: string;
  side: "completed" | "failed";
  points: number;
  status: "escrowed" | "won" | "lost" | "refunded";
  client_op_id: string | null;
  created_at: string;
}

export type LedgerKind = "grant" | "stake" | "payout" | "refund" | "mint" | "adjust";

export interface LedgerRow {
  id: string;
  profile_id: string;
  kind: LedgerKind;
  points: number;
  quest_id: string | null;
  stake_id: string | null;
  note: string;
  created_at: string;
}

export interface SigningRow {
  id: string;
  agency_id: string;
  hero_id: string;
  note: string;
  status: "pending" | "signed" | "released";
  created_at: string;
}

export interface SigningView extends SigningRow {
  agency: ProfileRow;
  hero: ProfileRow;
}

export interface CrewRow {
  id: string;
  name: string;
  captain_id: string;
  quest_id: string | null;
  motto: string;
  created_at: string;
}

export interface CrewView extends CrewRow {
  captain: ProfileRow;
  questTitle: string;
  members: ProfileRow[];
  iJoined: boolean;
}

export interface HeroStatsRow {
  hero_id: string;
  balance: number;
  earned: number;
  minted: number;
  won: number;
  staked: number;
  quests_done: number;
  stakes_won: number;
}

export interface RankingView {
  hero: ProfileRow;
  stats: HeroStatsRow;
}

export interface PlaceView {
  questId: string;
  title: string;
  place: string;
  lat: number;
  lng: number;
  status: QuestStatus;
  rewardPoints: number;
}
