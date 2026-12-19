/**
 * The journal card list — MeyActionCards newest-first, shared by the
 * shelf and the entry page's master-detail layout. Skeleton while the
 * mirror loads; the empty invite renders only once the shelf is
 * confirmed empty (callers that embed this in a layout pass their own
 * empty handling by checking the hook first when needed).
 */
"use client";

import { useMemo } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { MeyCard } from "@meymatrix/ui";
import { byNewestJournal, meyJournalStore, type MeyJournalRow } from "@/lib/enlighten";
import JournalCard from "./JournalCard";

/** `null` while the mirror loads — a skeleton, never the empty shelf. */
export function useSortedJournalEntries(): MeyJournalRow[] | null {
  const rows = useMeyStoreRows(meyJournalStore);
  return useMemo(() => (rows === null ? null : [...rows].sort(byNewestJournal)), [rows]);
}

export default function JournalCardList({
  selectedId,
  onSelect,
}: {
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const entries = useSortedJournalEntries();

  if (entries === null) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4" aria-label="Opening journal">
        {[0, 1].map((i) => (
          <MeyCard key={i} element="sun" className="w-full animate-pulse">
            <div className="grid gap-2 py-2">
              <div className="h-5 w-2/3 rounded bg-av-ink/10" />
              <div className="h-4 w-full rounded bg-av-ink/10" />
              <div className="h-4 w-5/6 rounded bg-av-ink/10" />
            </div>
          </MeyCard>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {entries.map((entry) => (
        <JournalCard
          key={entry.id}
          entry={entry}
          selected={entry.id === selectedId}
          onSelect={onSelect ? () => onSelect(entry.id) : undefined}
        />
      ))}
    </div>
  );
}
