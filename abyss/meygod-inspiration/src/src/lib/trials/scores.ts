/** Trial scoring law — pure math, no UI.
 *
 * Power = (air + water + earth + fire) × sky × abyss.
 * - Elements are /100 each (may exceed 100 via bonus → S+ tiers).
 * - Sky is a multiplier >1× (transcend); abyss is a multiplier (failure hold).
 * - Sun IS the output (center Power), not an input.
 */

export type Rank = "F" | "E" | "D" | "C" | "B" | "A" | "S" | "S+" | "S++" | "S+++";

export interface TrialInputs {
  air: number;
  water: number;
  earth: number;
  fire: number;
  /** multiplier, e.g. 1.1 */
  sky: number;
  /** multiplier, e.g. 1.0 */
  abyss: number;
}

export function calcPower(i: TrialInputs): number {
  const sum = i.air + i.water + i.earth + i.fire;
  return sum * i.sky * i.abyss;
}

/** Solo-leveling style element ladder (/100 scale). */
export function elementRank(v: number): Rank {
  if (v >= 150) return "S+++";
  if (v > 120) return "S++";
  if (v > 100) return "S+";
  if (v >= 100) return "S";
  if (v >= 90) return "A";
  if (v >= 80) return "B";
  if (v >= 65) return "C";
  if (v >= 50) return "D";
  if (v >= 30) return "E";
  return "F";
}

/** Log-interpolated sky ladder. Anchors: 1×=F … 10×=S … 100×=S+++.
 * Anything below 1× floors to F. */
export function skyRank(m: number): Rank {
  if (m >= 100) return "S+++";
  if (m >= 40) return "S++";
  if (m >= 15) return "S+";
  if (m >= 10) return "S";
  if (m >= 6) return "A";
  if (m >= 4) return "B";
  if (m >= 2.5) return "C";
  if (m >= 1.6) return "D";
  if (m >= 1.2) return "E";
  return "F";
}

/** Log-interpolated abyss ladder. Anchors: 0.5×=F, 1×=A, 1.1×=S, 2×=S+++. */
export function abyssRank(m: number): Rank {
  if (m >= 2) return "S+++";
  if (m >= 1.5) return "S++";
  if (m >= 1.2) return "S+";
  if (m >= 1.1) return "S";
  if (m >= 1.0) return "A";
  if (m >= 0.9) return "B";
  if (m >= 0.8) return "C";
  if (m >= 0.65) return "D";
  if (m >= 0.55) return "E";
  return "F";
}

/** Center overall grade — element ladder scaled ×4 (perfect 100×4 day = 400 = S).
 * S+++ at ≥600 is near-impossible by design (exponential ceiling signal). */
export function powerRank(p: number): Rank {
  if (p >= 600) return "S+++";
  if (p > 480) return "S++";
  if (p > 400) return "S+";
  if (p >= 400) return "S";
  if (p >= 360) return "A";
  if (p >= 320) return "B";
  if (p >= 260) return "C";
  if (p >= 200) return "D";
  if (p >= 120) return "E";
  return "F";
}

export function formatMult(m: number): string {
  const r = Math.round(m * 100) / 100;
  return `${r}×`;
}

export function formatPower(p: number): string {
  if (p >= 10000) return `${(Math.round((p / 1000) * 10) / 10).toFixed(1)}k`;
  if (p >= 1000) {
    const v = Math.round(p);
    return v.toLocaleString("en-US");
  }
  return `${Math.round(p * 10) / 10}`;
}

export function formatElement(v: number): string {
  return `${Math.round(v * 10) / 10}`;
}

/** Fixed rank colors — a rank always wears the same color everywhere
 * (mandala, history, ladders). F starts pink and climbs a heat ramp to
 * blood-red; every S tier is red with escalating fancy per +. */
export const RANK_COLORS: Record<Rank, string> = {
  F: "#ff5da2",
  E: "#ff8a4c",
  D: "#ffd23d",
  C: "#3ddc84",
  B: "#44d9ff",
  A: "#ffb020",
  S: "#ff0606",
  "S+": "#ff0606",
  "S++": "#ff0606",
  "S+++": "#ff0606",
};

/** Plus-tier level for S ranks (0 for S, up to 3). -1 for non-S. */
export function rankPlusLevel(r: Rank): number {
  if (r === "S+++") return 3;
  if (r === "S++") return 2;
  if (r === "S+") return 1;
  if (r === "S") return 0;
  return -1;
}

/** Fancy per +: escalating red glow as text-shadow (undefined below S+). */
export function rankGlow(r: Rank): string | undefined {
  const l = rankPlusLevel(r);
  if (l <= 0) return undefined;
  if (l === 1) return "0 0 12px rgba(255,6,6,0.45)";
  if (l === 2) return "0 0 14px rgba(255,6,6,0.6), 0 0 44px rgba(255,6,6,0.35)";
  return "0 0 16px rgba(255,6,6,0.75), 0 0 60px rgba(255,6,6,0.5), 0 0 120px rgba(255,6,6,0.3)";
}

/** Round power to the nearest 10 for display. */
export function roundPower10(p: number): number {
  return Math.round(p / 10) * 10;
}

export function formatPower10(p: number): string {
  return roundPower10(p).toLocaleString("en-US");
}
