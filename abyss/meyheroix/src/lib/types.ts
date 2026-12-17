/** Row shapes for the meyheroix_ tables (see supabase/migrations 20261211120101-04). */

export interface HeroRow {
  id: string;
  user_id: string | null;
  slug: string;
  display_name: string;
  title_line: string;
  persona: string;
  location: string;
  avatar_url: string | null;
  joined_at: string;
}

export interface BadgeRow {
  id: string;
  slug: string;
  name: string;
  blurb: string;
  sort: number;
}

export interface DeedRow {
  id: string;
  hero_id: string;
  title: string;
  story: string;
  category: string;
  impact_points: number;
  photo_url: string | null;
  photo_credit: string;
  photo_source: "commons" | "upload";
  commons_query: string;
  created_at: string;
}

export type ReactionKind = "support" | "inspired";

export interface ChallengeRow {
  id: string;
  slug: string;
  title: string;
  blurb: string;
  category: string;
  difficulty: string;
  bonus_points: number;
  photo_url: string | null;
  commons_query: string;
  sort: number;
}

export interface ObjectiveRow {
  id: string;
  challenge_id: string;
  title: string;
  detail: string;
  points: number;
  sort: number;
}

export type LedgerKind =
  | "deed_verified"
  | "objective_completed"
  | "challenge_completed"
  | "support_received"
  | "inspired_received";

export interface LedgerRow {
  id: string;
  hero_id: string;
  kind: LedgerKind;
  points: number;
  ref_type: string;
  ref_id: string | null;
  actor_id: string | null;
  note: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  hero_id: string;
  kind: string;
  title: string;
  body: string;
  ref_type: string;
  ref_id: string | null;
  is_read: boolean;
  created_at: string;
}

/** A deed enriched for display: hero, live Commons photo, reaction counts. */
export interface DeedView extends DeedRow {
  hero: HeroRow;
  photo: { url: string; credit: string } | null;
  supports: number;
  inspired: number;
  myReactions: ReactionKind[];
}

export const DEED_CATEGORIES = ["Coast", "Nature", "Community", "Education", "Health"] as const;

export interface HeroScore {
  hero: HeroRow;
  total: number;
  byKind: Record<LedgerKind, number>;
  deeds: number;
  challengesCompleted: number;
}
