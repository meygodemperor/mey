"use client";

import { useMemo, useState } from "react";
import { MeyCard, MeyInput, MeyLabel } from "@meymatrix/ui";
import { CREW } from "@/lib/content";

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("");
}

/** CrewGrid — the Water directory with a plain search over names, roles,
 * and stations. Filter state is visit-only; the roster itself is fixed. */
export default function CrewGrid() {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CREW;
    return CREW.filter((c) => `${c.name} ${c.role} ${c.station}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="grid gap-6">
      <div className="grid max-w-md gap-1.5">
        <MeyLabel htmlFor="crew-search">Search the roster</MeyLabel>
        <MeyInput
          id="crew-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="A name, a role, a station…"
        />
      </div>
      <p aria-live="polite" className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        {shown.length} of {CREW.length} hands
        {query ? ` matching “${query}”` : ""}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => (
          <MeyCard key={c.id} className="h-full">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="font-heading grid size-11 shrink-0 place-items-center rounded-full text-base font-semibold"
                style={{ background: "color-mix(in srgb, var(--mey-accent) 18%, var(--mey-surface-muted))", color: "var(--mey-accent)", border: "1px solid var(--mey-line-strong)" }}
              >
                {initials(c.name)}
              </span>
              <div className="min-w-0">
                <h3 className="font-heading truncate text-lg leading-tight font-semibold">{c.name}</h3>
                <p className="truncate text-sm" style={{ color: "var(--mey-accent)" }}>{c.role}</p>
              </div>
            </div>
            <p className="mt-3 text-sm font-semibold">{c.station}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{c.note}</p>
            <div className="mt-4">
              <div className="flex items-baseline justify-between text-xs" style={{ color: "var(--mey-text-muted)" }}>
                <span className="font-mono tracking-[0.1em] uppercase">Drills proved</span>
                <span className="font-mono font-bold" style={{ color: "var(--mey-text)" }}>{c.drillsDone} / {c.drillsTotal}</span>
              </div>
              <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--mey-surface-muted)" }}>
                <div className="h-full rounded-full" style={{ width: `${Math.round((c.drillsDone / c.drillsTotal) * 100)}%`, background: "var(--mey-accent)" }} />
              </div>
            </div>
            <p className="mt-3 flex items-baseline justify-between border-t pt-3 text-xs" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
              <span>{c.seasonWatches} watches this season</span>
              <span className="font-mono tracking-[0.1em] uppercase">{c.since}</span>
            </p>
          </MeyCard>
        ))}
      </div>
      {shown.length === 0 && (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          No hand answers to that name on this coast. Try a station — Vennel, Gullhaven, Kellan, Lowlight, Harrowmere, Sable, Anselm.
        </p>
      )}
    </div>
  );
}
