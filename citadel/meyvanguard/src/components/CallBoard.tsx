"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyCard } from "@meymatrix/ui";
import type { SquadLine } from "@/lib/board-types";

/**
 * SquadUpButton — raising your hand for a Squad, persisted: signed-in
 * heroes toggle a meyvanguard_squad_signups row via /api/squads and
 * the board count derives from the rows. Signed-out heroes get the
 * seat path (browsing is public; acting needs a seat).
 */
function SquadUpButton({ squad, signedIn }: { squad: SquadLine; signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/squads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ squadId: squad.id }),
      });
      if (!res.ok) throw new Error("failed");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const style = squad.mine
    ? { border: "1px solid var(--dir-accent, #22e06a)", color: "var(--dir-accent, #22e06a)", background: "transparent" }
    : { background: "var(--dir-accent, #22e06a)", color: "#ffffff", border: "1px solid transparent" };
  const label = failed ? "Try again" : squad.mine ? "Hand raised ✓" : "Squad up";

  if (!signedIn) {
    return (
      <span className="mt-3 flex items-center gap-2">
        <Link href="/login?next=/call" className="rounded-full px-4 py-1.5 text-xs font-semibold" style={style}>
          {label}
        </Link>
        <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
          {squad.signups} in
        </span>
      </span>
    );
  }
  return (
    <span className="mt-3 flex items-center gap-2">
      <button
        type="button"
        aria-pressed={squad.mine}
        aria-label={squad.mine ? `Leave ${squad.leaderName}'s Squad` : `Squad up with ${squad.leaderName}`}
        disabled={busy}
        onClick={() => void toggle()}
        className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60"
        style={style}
      >
        {label}
      </button>
      <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
        {squad.signups} in
      </span>
    </span>
  );
}

/**
 * CallBoard — the squad board: named heroes by rank, each looking for
 * a Squad. Counts and hand-raises come from meyvanguard_squad_signups.
 */
export default function CallBoard({ squads, signedIn }: { squads: SquadLine[]; signedIn: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2" data-call-board>
      {squads.map((s) => (
        <MeyCard key={s.id} className="flex gap-4 p-5 text-left">
          <div
            className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-lg"
            style={{ border: "1px solid var(--dir-accent, #22e06a)" }}
            aria-label={`Rank ${s.leaderRank}`}
          >
            <span className="text-xl leading-none font-bold" style={{ color: "var(--dir-accent, #22e06a)" }}>
              {s.leaderRank}
            </span>
            <span className="mt-1 font-mono text-[8px] tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>
              RANK
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-semibold" style={{ color: "var(--mey-text)" }}>
              {s.leaderName}{" "}
              <span className="font-mono text-[11px] font-normal" style={{ color: "var(--mey-text-muted)" }}>
                {s.leaderHandle} · {s.leaderTown}
              </span>
            </p>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text)" }}>
              {s.name}
            </p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Looking for: {s.lookingFor}
            </p>
            <SquadUpButton squad={s} signedIn={signedIn} />
          </div>
        </MeyCard>
      ))}
    </div>
  );
}
