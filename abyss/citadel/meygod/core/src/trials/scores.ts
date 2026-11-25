/**
 * Trial scoring law — pure math, no UI.
 *
 * Each of the four elements is marked with one choice:
 *   refusal 0/5 (F) · try 1/5 (E) · pass 5/5 (A) · boon 6/5 (S)
 *
 * Sky (transcend) is never entered by hand — its multiplier is derived from
 * the day's element ranks. Abyss (failure) auto-fills from the elements but
 * the hero may override it upward to pass or boon.
 *
 *   Power = (air + water + earth + fire) × sky × abyss
 *
 * The sun rank is read from Power and lives at the mandala center; the
 * element letter grades never leave their own cards.
 */

export type Choice = "refusal" | "try" | "pass" | "boon";

export type Rank =
  | "F"
  | "E"
  | "D"
  | "C"
  | "B"
  | "A"
  | "S"
  | "S+"
  | "S++"
  | "S+++";

/** Element choice → /5 value. */
export const CHOICE_VALUE: Record<Choice, number> = {
  refusal: 0,
  try: 1,
  pass: 5,
  boon: 6,
};

/** Element choice → human label. */
export const CHOICE_LABEL: Record<Choice, string> = {
  refusal: "Refusal",
  try: "Try",
  pass: "Pass",
  boon: "Boon",
};

/** The four choices in display order. */
export const CHOICES: Choice[] = ["refusal", "try", "pass", "boon"];

/** /5 value → letter grade (0=F … 6=S). Intermediate grades are reserved
 * for a finer capture later; today only F/E/A/S are reachable. */
export function valueRank(v: number): Rank {
  if (v >= 9) return "S+++";
  if (v >= 8) return "S++";
  if (v >= 7) return "S+";
  if (v >= 6) return "S";
  if (v >= 5) return "A";
  if (v >= 4) return "B";
  if (v >= 3) return "C";
  if (v >= 2) return "D";
  if (v >= 1) return "E";
  return "F";
}

export function choiceValue(c: Choice): number {
  return CHOICE_VALUE[c];
}

export function choiceRank(c: Choice): Rank {
  return valueRank(CHOICE_VALUE[c]);
}

/** Fixed rank colors — a rank wears the same color everywhere. F starts
 * pink and climbs a heat ramp to blood-red; every S tier is red. */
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

/** Rank → pill count. F fills none, each step up fills one, A is a full
 * five, S and its plus tiers push past five (the boon animation). This is
 * the single bridge between a letter grade and the /5 pill row. */
export function rankPills(r: Rank): number {
  switch (r) {
    case "F":
      return 0;
    case "E":
      return 1;
    case "D":
      return 2;
    case "C":
      return 3;
    case "B":
      return 4;
    case "A":
      return 5;
    case "S":
      return 6;
    case "S+":
      return 7;
    case "S++":
      return 8;
    case "S+++":
      return 9;
  }
}

/** Escalating red glow per plus tier, as a text-shadow. */
export function rankGlow(r: Rank): string | undefined {
  const l = rankPlusLevel(r);
  if (l <= 0) return undefined;
  if (l === 1) return "0 0 12px rgba(255,6,6,0.45)";
  if (l === 2) return "0 0 14px rgba(255,6,6,0.6), 0 0 44px rgba(255,6,6,0.35)";
  return "0 0 16px rgba(255,6,6,0.75), 0 0 60px rgba(255,6,6,0.5), 0 0 120px rgba(255,6,6,0.3)";
}

// --- Sky (transcend) multiplier -------------------------------------------

export type SkyRank = "refusal" | "try" | "pass" | "S" | "S+" | "S++";

/** Sky's success rank, derived from the four elements:
 *  all refusal → refusal; 1 boon → pass; 2 → S; 3 → S+; 4 → S++;
 *  otherwise any pass → try, else try. */
export function skyRank(elements: readonly Choice[]): SkyRank {
  if (elements.every((c) => c === "refusal")) return "refusal";
  const boons = elements.filter((c) => c === "boon").length;
  if (boons >= 4) return "S++";
  if (boons === 3) return "S+";
  if (boons === 2) return "S";
  if (boons === 1) return "pass";
  return "try";
}

/** Sky multiplier by success rank. */
export const SKY_MULT: Record<SkyRank, number> = {
  refusal: 0.5,
  try: 1,
  pass: 1.1,
  S: 2,
  "S+": 5,
  "S++": 10,
};

export const SKY_RANK_COLOR: Record<SkyRank, string> = {
  refusal: RANK_COLORS.F,
  try: RANK_COLORS.E,
  pass: RANK_COLORS.A,
  S: RANK_COLORS.S,
  "S+": RANK_COLORS["S+"],
  "S++": RANK_COLORS["S++"],
};

export function skyMultiplier(elements: readonly Choice[]): number {
  return SKY_MULT[skyRank(elements)];
}

/** Sky's letter grade — the same shape as an element's, so the mandala can
 * stamp it identically: refusal F, try E, pass A, then the S tiers. */
export function skyRankToRank(s: SkyRank): Rank {
  switch (s) {
    case "refusal":
      return "F";
    case "try":
      return "E";
    case "pass":
      return "A";
    case "S":
      return "S";
    case "S+":
      return "S+";
    case "S++":
      return "S++";
  }
}

// --- Abyss (failure) multiplier --------------------------------------------

/** Abyss multiplier by choice. */
export const ABYSS_MULT: Record<Choice, number> = {
  refusal: 0.5,
  try: 0.9,
  pass: 1,
  boon: 1.1,
};

/** Failure auto-fill. A clean or fully-strong day refuses (there was no
 * failure to answer for); any day with a real shortfall — an element only
 * tried or refused, but not every element — falls to try. */
export function autoFailure(elements: readonly Choice[]): Choice {
  const allRefusal = elements.every((c) => c === "refusal");
  const allStrong = elements.every((c) => c === "pass" || c === "boon");
  if (allRefusal || allStrong) return "refusal";
  return "try";
}

// --- Power ------------------------------------------------------------------

export interface TrialInputs {
  air: Choice;
  water: Choice;
  earth: Choice;
  fire: Choice;
  /** failure — auto-filled, overridable upward to pass or boon */
  abyss: Choice;
}

export function elementSum(i: TrialInputs): number {
  return (
    choiceValue(i.air) +
    choiceValue(i.water) +
    choiceValue(i.earth) +
    choiceValue(i.fire)
  );
}

/** Power = sum × sky × abyss. The raw product is rounded down unless sky
 * reached pass (≥ 1.1×), in which case it rounds up. */
export function calcPower(i: TrialInputs): number {
  const elements = [i.air, i.water, i.earth, i.fire];
  const sky = skyMultiplier(elements);
  const raw = elementSum(i) * sky * ABYSS_MULT[i.abyss];
  return sky >= 1.1 ? Math.ceil(raw) : Math.floor(raw);
}

/** The sun rank — read from Power, separate from the element grades. */
export function powerRank(p: number): Rank {
  if (p >= 260) return "S+++";
  if (p >= 200) return "S++";
  if (p >= 120) return "S+";
  if (p >= 90) return "S";
  if (p >= 60) return "A";
  if (p >= 35) return "B";
  if (p >= 20) return "C";
  if (p >= 8) return "D";
  if (p > 0) return "E";
  return "F";
}

// --- Formatting -------------------------------------------------------------

export function formatMult(m: number): string {
  const r = Math.round(m * 100) / 100;
  return `${r}×`;
}

export function formatElement(v: number): string {
  return `${Math.round(v * 10) / 10}`;
}

/** "3/5" style value string; boon reads 6/5. */
export function formatPill(v: number): string {
  return `${Math.round(v)}/5`;
}

/** Power rounded to the nearest 10 for the center display. */
export function roundPower10(p: number): number {
  return Math.round(p / 10) * 10;
}

export function formatPower10(p: number): string {
  return roundPower10(p).toLocaleString("en-US");
}
