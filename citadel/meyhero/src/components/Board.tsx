"use client";

/**
 * Board — the public-office rankings table, derived live from the ledger
 * (meyhero_rankings view). This Week / All Time spans; the signed-in
 * hero's row glows and the "pts to #N" note derives from the rows.
 */
import { useState } from "react";
import { MeyButton, MeyCard, MeyIcon } from "@meymatrix/ui";
import type { RankingView } from "@/lib/types";

const MEDALS = ["👑", "🥈", "🥉"] as const;
type Span = "week_points" | "all_points";

export function boardNote(rows: RankingView[], myHeroId: string | null, span: Span): string {
  if (!myHeroId) return "Sign in to see where you'd sit in office — ranks are public record here.";
  const idx = rows.findIndex((r) => r.hero.id === myHeroId);
  if (idx === -1) return "No points yet — log a deed and gather attestations to take office.";
  const you = rows[idx];
  if (idx === 0) {
    return `You hold office at #1 — ${you[span]} pts. Every point auditable in the Archive.`;
  }
  const above = rows[idx - 1];
  const gap = above[span] - you[span];
  return `You are #${idx + 1} — ${gap} pts to #${idx}. Protect your ${you.streak_days}-day streak.`;
}

export function Board({
  rows,
  myHeroId,
  defaultSpan = "week_points",
}: {
  rows: RankingView[];
  myHeroId: string | null;
  defaultSpan?: Span;
}) {
  const [span, setSpan] = useState<Span>(defaultSpan);
  const sorted = [...rows].sort((a, b) => b[span] - a[span]);

  return (
    <div>
      <div className="mb-6 flex justify-center gap-2" role="group" aria-label="Leaderboard span">
        {(
          [
            ["week_points", "This Week"],
            ["all_points", "All Time"],
          ] as const
        ).map(([value, label]) => {
          const active = span === value;
          return (
            <MeyButton
              key={value}
              size="sm"
              variant="outline"
              aria-pressed={active}
              onClick={() => setSpan(value)}
              style={
                active
                  ? { background: "#ffffff", color: "#020617", borderColor: "#ffffff" }
                  : undefined
              }
            >
              {label}
            </MeyButton>
          );
        })}
      </div>
      <MeyCard className="mx-auto max-w-2xl overflow-hidden" style={{ padding: 0 }}>
        {sorted.map((row, i) => {
          const you = myHeroId === row.hero.id;
          return (
            <div
              key={row.hero.id}
              className={`flex items-center gap-3 px-5 py-3 text-sm${i > 0 ? " border-t" : ""}`}
              style={
                {
                  borderColor: "var(--mey-line)",
                  background: you ? "color-mix(in srgb, var(--mey-accent) 10%, transparent)" : undefined,
                } as React.CSSProperties
              }
            >
              <span className="w-6 shrink-0 text-center font-mono" style={{ color: "var(--mey-warning)" }}>
                {MEDALS[i] ?? `#${i + 1}`}
              </span>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold"
                style={{
                  background: "color-mix(in srgb, var(--mey-accent) 22%, transparent)",
                  color: "var(--mey-text)",
                }}
                aria-hidden="true"
              >
                {row.hero.display_name.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium" style={{ color: "var(--mey-text)" }}>
                  {row.hero.display_name}
                  {you ? " (you)" : ""}
                </span>
                <span className="flex items-center gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  <MeyIcon name="flame" size={11} />
                  {row.streak_days}-day · Lv{row.level} · {row.hero.path}
                </span>
              </span>
              <span className="shrink-0 font-mono" style={{ color: "var(--mey-warning)" }}>
                +{row[span]} pts
              </span>
            </div>
          );
        })}
        {sorted.length === 0 && (
          <p className="px-5 py-8 text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No office held yet — the first verified deed opens the board.
          </p>
        )}
      </MeyCard>
      <p className="mt-4 text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
        {boardNote(sorted, myHeroId, span)}
      </p>
    </div>
  );
}
