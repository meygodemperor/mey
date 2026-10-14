import type { Database } from "./database.types";
import type { Choice } from "../trials/scores";
import type { ChoiceElementId, NoteId } from "../trials/elements";
import {
  sealValues,
  type TrialEntry,
} from "../trials/entry";

type PublicTables = Database["public"]["Tables"];

export type TrialEntryRow = PublicTables["meygod_trial_entries"]["Row"];
export type TrialEntryInsert = PublicTables["meygod_trial_entries"]["Insert"];
export type TrialEntryUpdate = PublicTables["meygod_trial_entries"]["Update"];
export type TrialSealRow = PublicTables["meygod_trial_seals"]["Row"];
export type TrialSealInsert = PublicTables["meygod_trial_seals"]["Insert"];

const CHOICES = new Set<Choice>(["refusal", "try", "pass", "boon"]);

/** Narrow a DB text column back to a Choice, rejecting anything unexpected. */
export function asChoice(value: string | null | undefined): Choice | null {
  return value && CHOICES.has(value as Choice) ? (value as Choice) : null;
}

/** Map a `meygod_trial_entries` row onto the client domain shape. */
export function rowToTrialEntry(row: TrialEntryRow): TrialEntry {
  return {
    date: row.date,
    marks: {
      air: asChoice(row.marks_air),
      water: asChoice(row.marks_water),
      earth: asChoice(row.marks_earth),
      fire: asChoice(row.marks_fire),
    },
    abyss: asChoice(row.abyss),
    abyssManual: row.abyss_manual,
    notes: {
      air: row.note_air,
      water: row.note_water,
      earth: row.note_earth,
      fire: row.note_fire,
      sky: row.note_sky,
      abyss: row.note_abyss,
      sun: row.note_sun,
    },
    cast: {
      air: row.cast_air,
      water: row.cast_water,
      earth: row.cast_earth,
      fire: row.cast_fire,
      sky: row.cast_sky,
      abyss: row.cast_abyss,
      sun: row.cast_sun,
    },
    sealed: row.sealed,
    sealedAt: row.sealed_at ? Date.parse(row.sealed_at) : null,
  };
}

/** Full insert payload for a fresh day's entry. */
export function entryToRow(entry: TrialEntry, userId: string): TrialEntryInsert {
  return {
    user_id: userId,
    date: entry.date,
    marks_air: entry.marks.air,
    marks_water: entry.marks.water,
    marks_earth: entry.marks.earth,
    marks_fire: entry.marks.fire,
    abyss: entry.abyss,
    abyss_manual: entry.abyssManual,
    note_air: entry.notes.air,
    note_water: entry.notes.water,
    note_earth: entry.notes.earth,
    note_fire: entry.notes.fire,
    note_sky: entry.notes.sky,
    note_abyss: entry.notes.abyss,
    note_sun: entry.notes.sun,
    cast_air: entry.cast.air,
    cast_water: entry.cast.water,
    cast_earth: entry.cast.earth,
    cast_fire: entry.cast.fire,
    cast_sky: entry.cast.sky,
    cast_abyss: entry.cast.abyss,
    cast_sun: entry.cast.sun,
    sealed: entry.sealed,
    sealed_at: entry.sealedAt ? new Date(entry.sealedAt).toISOString() : null,
  };
}

/** Single-column patch for one element's mark. */
export function markPatch(id: ChoiceElementId, choice: Choice | null): TrialEntryUpdate {
  return { [`marks_${id}`]: choice } as TrialEntryUpdate;
}

/** Single-column patch for one card's note. */
export function notePatch(id: NoteId, text: string): TrialEntryUpdate {
  return { [`note_${id}`]: text } as TrialEntryUpdate;
}

/** Patch marking one direction as cast. */
export function castPatch(id: NoteId): TrialEntryUpdate {
  return { [`cast_${id}`]: true } as TrialEntryUpdate;
}

/** Patch for the resolved failure, optionally from a manual override. */
export function abyssPatch(choice: Choice | null): TrialEntryUpdate {
  return choice === null
    ? { abyss: null, abyss_manual: false }
    : { abyss: choice, abyss_manual: true };
}

/** Build the seal-ledger insert from a completed entry. */
export function sealToRow(
  entry: TrialEntry,
  userId: string,
  entryId: string,
): TrialSealInsert {
  const values = sealValues(entry);
  return {
    user_id: userId,
    entry_id: entryId,
    date: entry.date,
    element_sum: values.elementSum,
    sky_rank: values.skyRank,
    sky_multiplier: values.skyMultiplier,
    abyss_multiplier: values.abyssMultiplier,
    power: values.power,
    power_rank: values.powerRank,
  };
}
