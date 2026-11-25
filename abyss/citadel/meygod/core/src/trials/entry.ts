import {
  ABYSS_MULT,
  autoFailure,
  calcPower,
  elementSum,
  powerRank,
  skyMultiplier,
  skyRank,
  type Choice,
  type Rank,
  type SkyRank,
  type TrialInputs,
} from "./scores";
import { CHOICE_ELEMENTS, type ChoiceElementId, type NoteId } from "./elements";

/**
 * One day's training. `marks` holds the four element choices; `sky` has no
 * value (its multiplier is derived); `abyss` auto-fills from the marks but
 * the hero may override it upward.
 */
export interface TrialEntry {
  /** ISO local day key, e.g. "2026-09-22" */
  date: string;
  marks: Record<ChoiceElementId, Choice | null>;
  /** resolved failure choice — null until all marks are set */
  abyss: Choice | null;
  /** true once the hero overrides the auto failure */
  abyssManual: boolean;
  notes: Record<NoteId, string>;
  /** which directions the hero has cast (sealed) today, per attribute */
  cast: Record<NoteId, boolean>;
  sealed: boolean;
  sealedAt: number | null;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local day key, zero-padded so it sorts and stores as a Postgres `date`. */
export function dayKey(ms = Date.now()): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function emptyNotes(): Record<NoteId, string> {
  return { air: "", water: "", earth: "", fire: "", sky: "", abyss: "", sun: "" };
}

export function emptyCast(): Record<NoteId, boolean> {
  return {
    air: false,
    water: false,
    earth: false,
    fire: false,
    sky: false,
    abyss: false,
    sun: false,
  };
}

export function emptyEntry(date = dayKey()): TrialEntry {
  return {
    date,
    marks: { air: null, water: null, earth: null, fire: null },
    abyss: null,
    abyssManual: false,
    notes: emptyNotes(),
    cast: emptyCast(),
    sealed: false,
    sealedAt: null,
  };
}

// --- Derived reads ----------------------------------------------------------

/** The four element marks, or null while any is unset. */
export function filledMarks(e: TrialEntry): Choice[] | null {
  const out: Choice[] = [];
  for (const id of CHOICE_ELEMENTS) {
    const m = e.marks[id];
    if (m === null) return null;
    out.push(m);
  }
  return out;
}

export function isComplete(e: TrialEntry): boolean {
  return filledMarks(e) !== null;
}

/** At least one element is above refusal — the bar for sealing a day. */
export function hasAnyLight(e: TrialEntry): boolean {
  return CHOICE_ELEMENTS.some((id) => {
    const m = e.marks[id];
    return m !== null && m !== "refusal";
  });
}

/** The four marks read as choices, with an unmarked light counting as a
 * refusal. This is the mandala's default "all F" state — nothing entered
 * reads as a day of refusal, not as an absence. */
export function resolvedMarks(e: TrialEntry): Choice[] {
  return CHOICE_ELEMENTS.map((id) => e.marks[id] ?? "refusal");
}

/** Failure's resolved choice — auto-filled when the hero left it alone. */
export function resolvedAbyss(e: TrialEntry): Choice {
  return e.abyss ?? autoFailure(resolvedMarks(e));
}

/** Recompute auto-abyss from the marks unless the hero overrode it. */
export function withAutoAbyss(e: TrialEntry): TrialEntry {
  if (e.abyssManual) return e;
  const marks = filledMarks(e);
  if (!marks) return { ...e, abyss: null };
  return { ...e, abyss: autoFailure(marks) };
}

export function resolveInputs(e: TrialEntry): TrialInputs {
  const m = resolvedMarks(e);
  return {
    air: m[0],
    water: m[1],
    earth: m[2],
    fire: m[3],
    abyss: resolvedAbyss(e),
  };
}

export function entryPower(e: TrialEntry): number {
  return calcPower(resolveInputs(e));
}

export function entrySkyRank(e: TrialEntry): SkyRank {
  return skyRank(resolvedMarks(e));
}

export function entrySkyMult(e: TrialEntry): number {
  return skyMultiplier(resolvedMarks(e));
}

export function entryAbyssMult(e: TrialEntry): number {
  return ABYSS_MULT[resolvedAbyss(e)];
}

export function entryPowerRank(e: TrialEntry): Rank {
  return powerRank(entryPower(e));
}

/** Every value frozen into the seal ledger at seal time. */
export interface TrialSealValues {
  elementSum: number;
  skyRank: SkyRank;
  skyMultiplier: number;
  abyssMultiplier: number;
  power: number;
  powerRank: Rank;
}

export function sealValues(e: TrialEntry): TrialSealValues {
  const inputs = resolveInputs(e);
  return {
    elementSum: elementSum(inputs),
    skyRank: skyRank(resolvedMarks(e)),
    skyMultiplier: skyMultiplier(resolvedMarks(e)),
    abyssMultiplier: ABYSS_MULT[resolvedAbyss(e)],
    power: entryPower(e),
    powerRank: entryPowerRank(e),
  };
}
