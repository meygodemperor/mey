"use client";

import { create } from "zustand";
import {
  emptyEntry,
  withAutoAbyss,
  type Choice,
  type TrialEntry,
} from "@meygod/core/trials";
import type { ChoiceElementId, NoteId } from "@meygod/core/trials";
import { saveToday, sealDay } from "@/app/trials/actions";

/**
 * The trials domain is owned by `@meygod/core/trials` — scoring, elements,
 * geometry, and the entry shape. Re-exported here so the app has a single
 * client-side entry point.
 */
export {
  dayKey,
  emptyEntry,
  emptyNotes,
  emptyCast,
  filledMarks,
  isComplete,
  hasAnyLight,
  resolvedMarks,
  resolvedAbyss,
  withAutoAbyss,
  resolveInputs,
  entryPower,
  entrySkyRank,
  entrySkyMult,
  entryAbyssMult,
  entryPowerRank,
  sealValues,
  type TrialEntry,
  type TrialSealValues,
  type Choice,
  type ChoiceElementId,
  type NoteId,
} from "@meygod/core/trials";

interface TrainingLogState {
  today: TrialEntry;
  history: TrialEntry[];
  /** True once a session is established — anonymous days stay local-only. */
  authed: boolean;
  /** True while a server write is in flight. */
  saving: boolean;
  syncError: string | null;

  /** Replace the day with the server's copy (called on load). */
  hydrate: (today: TrialEntry, history: TrialEntry[]) => void;
  setAuthed: (authed: boolean) => void;

  setMark: (id: ChoiceElementId, choice: Choice) => void;
  clearMark: (id: ChoiceElementId) => void;
  setAbyss: (choice: Choice | null) => void;
  setNote: (id: NoteId, text: string) => void;
  /** Cast (seal) one direction's entry for the day — the card becomes the
   * manifested spell. */
  castCard: (id: NoteId) => void;
  /** Seal the whole day — Power's action. */
  seal: () => Promise<{ error: string | null }>;
  reset: () => void;
}

export const useTrainingLog = create<TrainingLogState>()((set, get) => {
  /** Optimistically write the day to the server, unless anonymous or sealed. */
  function persist() {
    const { authed, today } = get();
    if (!authed || today.sealed) return;
    set({ saving: true });
    void saveToday(today).then(({ error }) => {
      set({ saving: false, syncError: error });
    });
  }

  return {
    today: emptyEntry(),
    history: [],
    authed: false,
    saving: false,
    syncError: null,

    hydrate: (today, history) => set({ today, history }),
    setAuthed: (authed) => set({ authed }),

    setMark: (id, choice) => {
      set((s) => ({
        today: withAutoAbyss({
          ...s.today,
          marks: { ...s.today.marks, [id]: choice },
        }),
      }));
      persist();
    },
    clearMark: (id) => {
      set((s) => ({
        today: withAutoAbyss({
          ...s.today,
          marks: { ...s.today.marks, [id]: null },
        }),
      }));
      persist();
    },
    setAbyss: (choice) => {
      set((s) =>
        choice === null
          ? { today: withAutoAbyss({ ...s.today, abyssManual: false }) }
          : { today: { ...s.today, abyss: choice, abyssManual: true } },
      );
      persist();
    },
    setNote: (id, text) => {
      set((s) => ({ today: { ...s.today, notes: { ...s.today.notes, [id]: text } } }));
      persist();
    },
    castCard: (id) => {
      set((s) => ({ today: { ...s.today, cast: { ...s.today.cast, [id]: true } } }));
      persist();
    },

    seal: async () => {
      const { authed, today } = get();
      if (!authed) return { error: "not_signed_in" };
      if (today.sealed) return { error: null };

      // Flush any pending edits before freezing the day.
      const save = await saveToday(today);
      if (save.error) return save;

      const { error } = await sealDay(today.date);
      if (error) return { error };

      set((s) => ({ today: { ...s.today, sealed: true, sealedAt: Date.now() } }));
      return { error: null };
    },

    reset: () => set({ today: emptyEntry() }),
  };
});
