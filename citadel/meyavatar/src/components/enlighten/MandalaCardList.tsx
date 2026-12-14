/**
 * The mandala card list — MeyActionCards most-recently-updated first,
 * shared by the shelf and the detail page's master-detail layout.
 */
"use client";

import { useMemo } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { MeyCard } from "@meymatrix/ui";
import { meyMandalaStore, type MeyMandalaRow } from "@/lib/mandala";
import MandalaCard from "./MandalaCard";

/** `null` while the mirror loads — a skeleton, never the empty shelf. */
export function useSortedMandalas(): MeyMandalaRow[] | null {
  const rows = useMeyStoreRows(meyMandalaStore);
  return useMemo(
    () => (rows === null ? null : [...rows].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))),
    [rows],
  );
}

export default function MandalaCardList({
  selectedId,
  onSelect,
}: {
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const mandalas = useSortedMandalas();

  if (mandalas === null) {
    return (
      <div className="grid gap-4" aria-label="Opening mandalas">
        {[0, 1].map((i) => (
          <MeyCard key={i} element="sun" className="w-full animate-pulse">
            <div className="grid gap-2 py-2">
              <div className="h-5 w-2/3 rounded bg-av-ink/10" />
              <div className="h-4 w-full rounded bg-av-ink/10" />
            </div>
          </MeyCard>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {mandalas.map((mandala) => (
        <MandalaCard
          key={mandala.id}
          mandala={mandala}
          selected={mandala.id === selectedId}
          onSelect={onSelect ? () => onSelect(mandala.id) : undefined}
        />
      ))}
    </div>
  );
}
