"use client";

import type { TrialEntry } from "@/lib/trials/training-log";
import TrialScoreCard from "./TrialScoreCard";

/** TrialHistory — the sealed days, newest first, each a MeyScoreCard. */
export default function TrialHistory({ trials }: { trials: TrialEntry[] }) {
  if (trials.length === 0) {
    return (
      <div className="landing-card mx-auto mt-4 max-w-2xl p-6 text-center">
        <p className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase">No trials yet</p>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Seal your first training — the archive is bare.
        </p>
      </div>
    );
  }

  return (
    <ol className="mx-auto mt-4 grid max-w-2xl grid-cols-1 gap-3 text-left">
      {trials.map((t) => (
        <TrialScoreCard key={t.date} trial={t} />
      ))}
    </ol>
  );
}
