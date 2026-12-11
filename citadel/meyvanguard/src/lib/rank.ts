/**
 * Rank + acts constants — the TS mirror of the SQL-side rules.
 * Points proposed by act kind (minted only at neighbour-quorum
 * verification), rank thresholds over ledger sums (mirrors
 * meyvanguard_rank_config), corps list for the profile editor.
 */

export const KIND_POINTS: Record<string, number> = {
  repair: 33,
  care: 22,
  patrol: 27,
  teach: 25,
  build: 44,
  vigil: 33,
  other: 11,
};

export const ACT_KINDS = Object.keys(KIND_POINTS).filter((k) => k !== "other").concat("other") as string[];

/** Thresholds mirroring meyvanguard_rank_config (seeded 555/222/66/0). */
export const RANK_THRESHOLDS: { rank: string; minPoints: number }[] = [
  { rank: "S", minPoints: 555 },
  { rank: "A", minPoints: 222 },
  { rank: "B", minPoints: 66 },
  { rank: "C", minPoints: 0 },
];

export function rankFromPoints(points: number): string {
  for (const t of RANK_THRESHOLDS) {
    if (points >= t.minPoints) return t.rank;
  }
  return "C";
}

export const RANK_TITLES: Record<string, string> = {
  S: "Hero",
  A: "Champion",
  B: "Fighter",
  C: "Recruit",
  D: "Recruit",
};

export const CORPS = ["Works", "Care", "Patrols", "Teaching", "Ledger", "Land"] as const;

export const ACT_QUORUM = 2;
