"use client";

/**
 * FeedGrid — filterable live deed grid (landing + /feed seat). Filters
 * derive from the deeds' own tags; attesting lives in DeedCard.
 */
import { useMemo, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import type { DeedView } from "@/lib/types";
import { DeedCard } from "./DeedCard";

export function FeedGrid({
  deeds,
  signedIn,
  myHeroId = null,
}: {
  deeds: DeedView[];
  signedIn: boolean;
  myHeroId?: string | null;
}) {
  const filters = useMemo(() => {
    const seen = new Set<string>();
    for (const d of deeds) for (const t of d.tags) seen.add(t);
    return ["All", ...[...seen].sort()];
  }, [deeds]);
  const [filter, setFilter] = useState<string>("All");
  const visible = useMemo(
    () => (filter === "All" ? deeds : deeds.filter((d) => d.tags.includes(filter))),
    [filter, deeds],
  );

  return (
    <div>
      {filters.length > 1 && (
        <div className="mb-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter deeds">
          {filters.map((f) => (
            <MeyButton
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </MeyButton>
          ))}
        </div>
      )}
      {visible.length === 0 ? (
        <p className="text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
          No deeds under {filter} yet — log the first one.
        </p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((d) => (
            <DeedCard key={d.id} deed={d} signedIn={signedIn} myHeroId={myHeroId} />
          ))}
        </div>
      )}
    </div>
  );
}
