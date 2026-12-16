"use client";

/**
 * Leaderboard — Silver League board with This Week / All Time spans.
 * Points, streaks and the "pts to #7" note all derive from lib/data.
 */
import { useState } from "react";
import { MeyButton, MeyCard, MeyIcon } from "@meymatrix/ui";
import { LEADERBOARD, boardNote, type BoardSpan } from "@/lib/data";

const MEDALS = ["👑", "🥈", "🥉"] as const;

export function Leaderboard() {
  const [span, setSpan] = useState<BoardSpan>("week");

  return (
    <div>
      <div className="mb-6 flex justify-center gap-2" role="group" aria-label="Leaderboard span">
        {(["week", "allTime"] as const).map((s) => {
          const active = span === s;
          return (
            <MeyButton
              key={s}
              size="sm"
              variant="outline"
              aria-pressed={active}
              onClick={() => setSpan(s)}
              style={
                active
                  ? { background: "#ffffff", color: "#020617", borderColor: "#ffffff" }
                  : undefined
              }
            >
              {s === "week" ? "This Week" : "All Time"}
            </MeyButton>
          );
        })}
      </div>
      <MeyCard className="mx-auto max-w-2xl overflow-hidden" style={{ padding: 0 }}>
        {LEADERBOARD.map((row, i) => (
          <div
            key={row.name}
            className={`flex items-center gap-3 px-5 py-3 text-sm${i > 0 ? " border-t" : ""}`}
            style={
              {
                borderColor: "var(--mey-line)",
                background: row.you ? "color-mix(in srgb, var(--mey-accent) 10%, transparent)" : undefined,
              } as React.CSSProperties
            }
          >
            <span className="w-6 shrink-0 text-center font-mono" style={{ color: "var(--mey-warning)" }}>
              {MEDALS[i] ?? `#${i + 1}`}
            </span>
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold"
              style={{ background: "color-mix(in srgb, var(--mey-accent) 22%, transparent)", color: "var(--mey-text)" }}
              aria-hidden="true"
            >
              {row.name.charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium" style={{ color: "var(--mey-text)" }}>
                {row.name}
              </span>
              <span className="flex items-center gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                <MeyIcon name="flame" size={11} />
                {row.streakDays}-day · Lv{row.level} · {row.path}
              </span>
            </span>
            <span className="shrink-0 font-mono" style={{ color: "var(--mey-warning)" }}>
              +{row[span]} pts
            </span>
          </div>
        ))}
      </MeyCard>
      <p className="mt-4 text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
        {boardNote(span)}
      </p>
    </div>
  );
}
