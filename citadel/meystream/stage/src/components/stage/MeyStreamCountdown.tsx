"use client";

import { useEffect, useState } from "react";
import { MeyCard } from "@meygod/core";

const SAST_OFFSET_MS = 2 * 3_600_000; // SAST is fixed UTC+2, no DST.
const TICK_MS = 1110; // angel-tuned tick: ~1s with character.

/** Next midnight in Africa/Johannesburg, as a Date. */
export function nextSastMidnight(from: Date = new Date()): Date {
  const sast = new Date(from.getTime() + SAST_OFFSET_MS);
  const midnightUtc = Date.UTC(sast.getUTCFullYear(), sast.getUTCMonth(), sast.getUTCDate() + 1);
  return new Date(midnightUtc - SAST_OFFSET_MS);
}

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

/**
 * MeyStreamCountdown — time left until the midnight (SAST) restart and day
 * rollover. Purely presentational; the rollover itself is owned by the Pi.
 */
export function MeyStreamCountdown({ label = "Next day rollover" }: { label?: string }) {
  // Null until mounted: server and client must render the same placeholder to
  // avoid a hydration mismatch (the clock ticks every second).
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(t);
  }, []);
  return (
    <MeyCard brand="meygod" className="w-full">
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">{label}</p>
      <p className="mt-2 font-mono text-3xl font-bold tabular-nums" data-testid="rollover-countdown">
        {now == null ? "--:--:--" : parts(nextSastMidnight(now).getTime() - now.getTime())}
      </p>
    </MeyCard>
  );
}
