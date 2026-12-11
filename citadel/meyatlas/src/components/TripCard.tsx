"use client";

import Link from "next/link";
import { MeyCard, MeyGlyph } from "@meymatrix/ui";
import type { TripRow } from "@/lib/atlas-db";
import { formatDay, formatMoney } from "@/lib/format";

export default function TripCard({
  trip,
  stopsCount,
  spentCents,
  firstFix,
}: {
  trip: TripRow;
  stopsCount: number;
  spentCents: number;
  firstFix?: string;
}) {
  return (
    <MeyCard interactive className="overflow-hidden p-0">
      <Link href={`/trips/${trip.id}`} className="block">
        {trip.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={trip.cover_url} alt="" loading="lazy" className="block aspect-[16/8] w-full object-cover" />
        ) : (
          <div className="atlas-graticule grid aspect-[16/8] w-full place-items-center" style={{ background: "var(--mey-surface-muted)" }}>
            <MeyGlyph element="compass" size={56} label="Compass rose" />
          </div>
        )}
        <div className="grid gap-1.5 p-5">
          <h3 className="m-0 font-heading text-xl leading-snug font-semibold">{trip.title}</h3>
          <p className="m-0 font-mono text-[0.68rem] tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            {formatDay(trip.starts_on)} → {formatDay(trip.ends_on)} · {stopsCount} {stopsCount === 1 ? "pin" : "pins"}
            {firstFix ? ` · ${firstFix}` : ""}
          </p>
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Spent {formatMoney(spentCents, trip.currency)}
            {trip.budget_cents > 0 ? ` of ${formatMoney(trip.budget_cents, trip.currency)} budgeted` : " · no budget ruled yet"}
          </p>
        </div>
      </Link>
    </MeyCard>
  );
}

