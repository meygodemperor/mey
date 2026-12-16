"use client";

/**
 * DeedFeed — the live mock feed: filter pills, glass deed cards with the
 * attest meter, verified deeds rimmed by the orbiting beam (pack
 * .water-beam). Attesting increments the count and seals the button,
 * exactly like the live page.
 */
import { useMemo, useState } from "react";
import { MeyButton, MeyCard, MeyTag } from "@meymatrix/ui";
import { DEEDS, FEED_FILTERS, type Deed } from "@/lib/data";
import { BadgeCheckIcon } from "./icons";

function DeedCard({ deed }: { deed: Deed }) {
  const [attests, setAttests] = useState(deed.attests);
  const [done, setDone] = useState(false);
  const pct = Math.min(100, Math.round((attests / deed.needed) * 100));

  return (
    <MeyCard className={deed.verified ? "water-beam p-5 text-left" : "p-5 text-left"}>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium" style={{ color: "var(--mey-text)" }}>
          {deed.name}{" "}
          <span style={{ color: "var(--mey-text-muted)" }}>
            {deed.handle} · {deed.time}
          </span>
        </span>
        {deed.verified && (
          <span className="flex items-center gap-1" style={{ color: "var(--mey-warning)" }}>
            <BadgeCheckIcon /> Verified
          </span>
        )}
      </div>
      <h3 className="mb-2 font-medium" style={{ color: "var(--mey-text)" }}>
        {deed.title}
      </h3>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {deed.tags.map((t) => (
          <MeyTag key={t} variant="secondary" className="font-mono text-[11px]" style={{ textTransform: "none" }}>
            #{t}
          </MeyTag>
        ))}
        <span className="font-mono text-[11px]" style={{ color: "var(--mey-warning)" }}>
          +{deed.hp} HP · {deed.place}
        </span>
      </div>
      <div
        className="mb-3 h-1 overflow-hidden rounded-full"
        style={{ background: "color-mix(in srgb, var(--mey-surface-muted) 80%, transparent)" }}
        role="progressbar"
        aria-valuenow={attests}
        aria-valuemin={0}
        aria-valuemax={deed.needed}
        aria-label={`${attests} of ${deed.needed} attests`}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: "var(--mey-accent)" }}
        />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {attests}/{deed.needed} attests to verify
        </span>
        <MeyButton
          size="sm"
          variant={done ? "secondary" : "default"}
          disabled={done}
          onClick={() => {
            setAttests((n) => n + 1);
            setDone(true);
          }}
        >
          {done ? "Attested ✓" : "Attest"}
        </MeyButton>
      </div>
    </MeyCard>
  );
}

export function DeedFeed() {
  const [filter, setFilter] = useState<(typeof FEED_FILTERS)[number]>("All");
  const visible = useMemo(
    () => (filter === "All" ? DEEDS : DEEDS.filter((d) => d.tags.includes(filter))),
    [filter],
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter deeds">
        {FEED_FILTERS.map((f) => (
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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((d) => (
          <DeedCard key={d.id} deed={d} />
        ))}
      </div>
    </div>
  );
}
