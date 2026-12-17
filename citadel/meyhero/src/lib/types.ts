/**
 * MeyHero row + view types — mirrors the meyhero_* schema (migrations
 * 20261217120001–09). DeedView/RankingView are the enriched server reads
 * the pages render; points fields always come from meyhero_ledger sums.
 */

export type HeroPath = "Guardian" | "Sage" | "Spark" | "Warden";
export type DeedStatus = "pending" | "verified" | "rejected";
export type LedgerKind = "mint" | "adjust";
export type ApplicationKind = "campaign" | "waitlist";
export type ApplicationStatus = "pending" | "accepted" | "declined";

export interface ProfileRow {
  id: string;
  user_id: string | null;
  slug: string;
  handle: string;
  display_name: string;
  city: string;
  path: HeroPath;
  bio: string;
  avatar_path: string | null;
  created_at: string;
}

export interface DeedRow {
  id: string;
  author_id: string;
  title: string;
  body: string;
  place: string;
  tags: string[];
  photo_url: string | null;
  photo_credit: string;
  photo_source: "commons" | "upload";
  commons_query: string;
  hp_proposed: number;
  quorum: number;
  status: DeedStatus;
  verified_at: string | null;
  created_at: string;
}

export interface DeedView extends DeedRow {
  author: ProfileRow;
  attests: number;
  iAttested: boolean;
  photo: { url: string; credit: string } | null;
}

export interface LedgerRow {
  id: string;
  hero_id: string;
  deed_id: string | null;
  kind: LedgerKind;
  points: number;
  note: string;
  created_at: string;
}

/** One row of meyhero_hero_stats joined to its profile (SQL-derived rank). */
export interface RankingView {
  hero: ProfileRow;
  all_points: number;
  week_points: number;
  verified_mints: number;
  streak_days: number;
  level: number;
}

export interface CampaignRow {
  id: string;
  title: string;
  brief: string;
  target_kind: string;
  status: "open" | "closed";
  commons_query: string;
  created_at: string;
}

export interface ApplicationRow {
  id: string;
  campaign_id: string | null;
  kind: ApplicationKind;
  email: string;
  name: string;
  handle: string;
  city: string;
  path: HeroPath;
  message: string;
  status: ApplicationStatus;
  hero_id: string | null;
  created_at: string;
}

export interface SquadRow {
  id: string;
  campaign_id: string | null;
  name: string;
  brief: string;
  created_at: string;
}

export interface SquadView extends SquadRow {
  campaignTitle: string;
  members: ProfileRow[];
  iJoined: boolean;
}

export interface NotificationRow {
  id: string;
  hero_id: string;
  kind: string;
  text: string;
  href: string;
  actor_id: string | null;
  read_at: string | null;
  created_at: string;
}

export interface PlaceView {
  place: string;
  deeds: number;
  verified: number;
  latest: DeedView[];
}
