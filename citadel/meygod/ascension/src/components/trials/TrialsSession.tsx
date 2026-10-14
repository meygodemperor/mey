"use client";

import { useEffect } from "react";
import { useMeyAuth } from "@meygod/auth/context";
import { dayKey, emptyEntry, useTrainingLog } from "@/lib/trials/training-log";
import { loadDay } from "@/app/trials/actions";

/**
 * Bridges the Mey identity to the trials store: when a session exists, load
 * the day's entry and sealed history from the server; when anonymous, keep
 * the day local-only. Renders nothing.
 */
export default function TrialsSession() {
  const { user, loading } = useMeyAuth();
  const hydrate = useTrainingLog((s) => s.hydrate);
  const setAuthed = useTrainingLog((s) => s.setAuthed);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (loading) return;

    if (!userId) {
      setAuthed(false);
      hydrate(emptyEntry(), []);
      return;
    }

    setAuthed(true);
    let active = true;
    void loadDay(dayKey()).then(({ entry, history }) => {
      if (!active) return;
      hydrate(entry ?? emptyEntry(), history);
    });

    return () => {
      active = false;
    };
  }, [userId, loading, hydrate, setAuthed]);

  return null;
}
