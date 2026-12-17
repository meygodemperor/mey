/**
 * MeyHero rank rules — the ONE home for numbers the UI and routes share.
 * Points themselves are never computed here for display (the SQL view
 * meyhero_hero_stats sums the ledger); this file owns the rules that
 * decide minting: quorum default, proposed-points bounds, and the path
 * boost (+10% when a deed's tags match the author's path — the promise
 * the landing Path cards make).
 */
import type { HeroPath } from "./types";

export const DEFAULT_QUORUM = 10;
export const HP_MIN = 10;
export const HP_MAX = 150;
export const HP_STEP = 5;

/** Landing copy (data.ts PATHS) and this map must name the same tags. */
export const PATH_BOOST_TAGS: Record<HeroPath, string[]> = {
  Guardian: ["cleanup", "repair", "water"],
  Sage: ["teach", "youth", "mentor"],
  Spark: ["food", "health", "donate", "blood", "meals"],
  Warden: ["climate", "trees", "ocean", "recycle", "reuse", "mangrove"],
};

export function pathBoostApplies(path: HeroPath, tags: string[]): boolean {
  const wanted = PATH_BOOST_TAGS[path];
  return tags.some((t) => wanted.includes(t.trim().toLowerCase()));
}

/** Points minted at quorum: proposed HP, +10% on a path-match (rounded). */
export function mintedPoints(path: HeroPath, tags: string[], hpProposed: number): number {
  if (!pathBoostApplies(path, tags)) return hpProposed;
  return Math.round(hpProposed * 1.1);
}

/** Display ladder mirror of the SQL CASE (migration 05) — labels only. */
export const LEVEL_THRESHOLDS: ReadonlyArray<readonly [number, number]> = [
  [3350, 12], [2800, 11], [2300, 10], [1850, 9], [1450, 8], [1100, 7],
  [820, 6], [580, 5], [380, 4], [220, 3], [100, 2], [0, 1],
];

export function levelForPoints(allPoints: number): number {
  for (const [min, level] of LEVEL_THRESHOLDS) {
    if (allPoints >= min) return level;
  }
  return 1;
}

/** Next level's threshold (null at the cap) — for "N pts to LvN" copy. */
export function nextLevelAt(allPoints: number): number | null {
  const asc = [...LEVEL_THRESHOLDS].reverse();
  for (const [min] of asc) {
    if (allPoints < min) return min;
  }
  return null;
}

export const HERO_PATHS: HeroPath[] = ["Guardian", "Sage", "Spark", "Warden"];

/** Compact relative time for feed cards ("2h", "1d") — derived, never typed. */
export function timeAgo(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return `${Math.floor(days / 30)}mo`;
}
