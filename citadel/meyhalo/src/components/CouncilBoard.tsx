"use client";

import { useState } from "react";
import { MeyButton, MeyCard, MeyTag } from "@meymatrix/ui";
import { PROPOSALS } from "@/lib/content";

type Vote = "for" | "against" | null;

/**
 * CouncilBoard — Sky Council proposals with a working rehearsal vote.
 * One hand, one vote: clicking the other side moves your vote, clicking
 * your own side withdraws it. Tallies are visit-only state.
 */
export default function CouncilBoard() {
  const [votes, setVotes] = useState<Record<string, Vote>>({});

  const cast = (id: string, side: Exclude<Vote, null>) => {
    setVotes((prev) => ({ ...prev, [id]: prev[id] === side ? null : side }));
  };

  return (
    <div className="grid gap-4">
      {PROPOSALS.map((p) => {
        const mine = votes[p.id] ?? null;
        const forCount = p.forVotes + (mine === "for" ? 1 : 0);
        const againstCount = p.againstVotes + (mine === "against" ? 1 : 0);
        const total = forCount + againstCount;
        const forPct = Math.round((forCount / total) * 100);
        return (
          <MeyCard key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-heading max-w-2xl text-2xl leading-tight font-semibold">{p.title}</h2>
              <div className="flex flex-wrap gap-2">
                <MeyTag variant={p.status === "Quorum reached" ? "default" : "secondary"}>{p.status}</MeyTag>
                <MeyTag variant="outline">{p.closes}</MeyTag>
              </div>
            </div>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Proposed by <span style={{ color: "var(--mey-text)" }}>{p.proposer}</span>
            </p>
            <p className="mt-3 max-w-3xl" style={{ color: "var(--mey-text-muted)" }}>{p.rationale}</p>

            <div className="mt-5">
              <div
                role="img"
                aria-label={`${forCount} for, ${againstCount} against`}
                className="flex h-2.5 overflow-hidden rounded-full"
                style={{ background: "var(--mey-danger)" }}
              >
                <div
                  className="h-full transition-[width] duration-300"
                  style={{ width: `${forPct}%`, background: "var(--mey-accent)" }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span>
                  <strong style={{ color: "var(--mey-accent)" }}>{forCount} for</strong>
                  <span style={{ color: "var(--mey-text-muted)" }}> · {againstCount} against</span>
                </span>
                <span className="font-mono text-xs tracking-[0.1em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {mine ? `Your vote: ${mine}` : "No vote cast yet"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <MeyButton
                variant={mine === "for" ? "default" : "outline"}
                onClick={() => cast(p.id, "for")}
                aria-pressed={mine === "for"}
              >
                Vote for
              </MeyButton>
              <MeyButton
                variant={mine === "against" ? "destructive" : "outline"}
                onClick={() => cast(p.id, "against")}
                aria-pressed={mine === "against"}
              >
                Vote against
              </MeyButton>
              {mine && (
                <span className="self-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  Click again to withdraw — Wren records it either way.
                </span>
              )}
            </div>
          </MeyCard>
        );
      })}
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Quorum is 24 hands. Votes on this page are a rehearsal tally kept in your browser — the real count is
        chalked on the Harrowmere tower door and read aloud at muster.
      </p>
    </div>
  );
}
