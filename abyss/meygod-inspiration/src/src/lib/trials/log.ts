"use client";

import { create } from "zustand";
import type { TrainingEntry } from "@/components/HeroTrainingDialog";

/** A sealed training cast — the altar's CastRecord shape, reskinned.
 * Manual entry-form seals are marks (durationSeconds null); timed sits
 * from a direction screen carry a real duration. MOCK ONLY: in-memory,
 * resets on reload. The ascension backend owns the real archive. */
export interface TrainingCast {
  id: number;
  /** chain path, e.g. "trials/training/meditation" */
  spellKey: string;
  status: "completed" | "abandoned";
  castAt: number;
  endedAt: number | null;
  durationSeconds: number | null;
  config: {
    duration?: string;
    form?: string;
    record?: string;
    note?: string;
  };
}

const DAY = 86_400_000;
const now = Date.now();
const at = (daysAgo: number, hour: number, min = 0) => {
  const d = new Date(now - daysAgo * DAY);
  d.setHours(hour, min, 0, 0);
  return d.getTime();
};

function mock(
  id: number,
  daysAgo: number,
  hour: number,
  durationMin: number,
  form: string,
  record: string,
  note: string,
): TrainingCast {
  const castAt = at(daysAgo, hour);
  return {
    id,
    spellKey: "trials/training/meditation",
    status: "completed",
    castAt,
    endedAt: castAt + durationMin * 60_000,
    durationSeconds: durationMin * 60,
    config: { duration: String(durationMin), form, record, note },
  };
}

/** Seed archive — a week of sits so streak + seated totals read live. */
const MOCK_MEDITATION_CASTS: TrainingCast[] = [
  mock(1, 6, 7, 10, "breath", "steady", "first minute the noise forgot me"),
  mock(2, 5, 7, 20, "mindfulness", "clear", "the mind found its seat"),
  mock(3, 4, 21, 10, "mantra", "heavy", "thick and slow, stayed anyway"),
  mock(4, 3, 7, 30, "breath", "bright", "the veil thinned"),
  mock(5, 2, 7, 10, "body-scan", "steady", "travelling the body, waking each part"),
  mock(6, 1, 7, 20, "breath", "clear", "unclouded, seeing straight"),
  mock(7, 1, 21, 5, "breath", "spent", "a short stilling before sleep"),
  mock(8, 0, 7, 10, "mindfulness", "steady", "this morning — even and unhurried"),
];

let nextId = 100;

interface TrainingLogState {
  casts: TrainingCast[];
  seal: (cast: Omit<TrainingCast, "id">) => void;
}

/** Map a dialog entry (manual seal — a mark, no duration) to a cast. */
export function entryToCast(e: TrainingEntry): Omit<TrainingCast, "id"> {
  const t = Date.now();
  return {
    spellKey: `trials/training/${e.type}`,
    status: "completed",
    castAt: t,
    endedAt: t,
    durationSeconds: null,
    config: {
      duration: e.values.duration != null ? String(e.values.duration) : undefined,
      form: e.values.form != null ? String(e.values.form) : undefined,
      record: e.values.record != null ? String(e.values.record) : undefined,
      note: e.values.note != null ? String(e.values.note) : undefined,
    },
  };
}

export const useTrainingLog = create<TrainingLogState>()((set) => ({
  casts: MOCK_MEDITATION_CASTS,
  seal: (cast) => set((s) => ({ casts: [{ ...cast, id: nextId++ }, ...s.casts] })),
}));
