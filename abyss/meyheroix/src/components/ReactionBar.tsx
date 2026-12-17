"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import { enqueueReaction, newOpId, readActionState, sendReaction, writeActionState } from "@/lib/offline";
import { formatNumber } from "@/lib/format";
import type { ReactionKind } from "@/lib/types";

/**
 * Support + Inspired — the ONLY applause buttons in MeyHeroix.
 * Optimistic in IndexedDB first (outbox op), then POSTed; counts also
 * stream live when other heroes react (Supabase Realtime).
 */
export default function ReactionBar({
  deedId,
  heroId,
  myHeroId,
  supports: initialSupports,
  inspired: initialInspired,
  myReactions,
}: {
  deedId: string;
  heroId: string;
  myHeroId: string | null;
  supports: number;
  inspired: number;
  myReactions: ReactionKind[];
}) {
  const pathname = usePathname();
  const [supports, setSupports] = useState(initialSupports);
  const [inspired, setInspired] = useState(initialInspired);
  const [mine, setMine] = useState<ReactionKind[]>(myReactions);
  const [queued, setQueued] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Restore my ticks from the IndexedDB action-state mirror (offline truth).
  useEffect(() => {
    if (!myHeroId) return;
    let live = true;
    void readActionState(myHeroId).then((row) => {
      if (!live || !row) return;
      const stored = row.myReactions[deedId];
      if (stored) setMine(stored);
    });
    return () => {
      live = false;
    };
  }, [deedId, myHeroId]);

  // Live counts: refetch on any reaction change for this deed.
  useEffect(() => {
    const client = getBrowserClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const off = subscribeTableChanges(client, {
      table: "meyheroix_deed_reactions",
      channelName: `meyheroix-reactions-${deedId}`,
      filter: `deed_id=eq.${deedId}`,
      onEvent: () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(async () => {
          const { data } = await client
            .from("meyheroix_deed_reactions")
            .select("kind,actor_id")
            .eq("deed_id", deedId);
          if (!mounted.current) return;
          const rows = (data ?? []) as Array<{ kind: ReactionKind; actor_id: string }>;
          setSupports(rows.filter((r) => r.kind === "support").length);
          setInspired(rows.filter((r) => r.kind === "inspired").length);
          if (myHeroId) {
            setMine(rows.filter((r) => r.actor_id === myHeroId).map((r) => r.kind));
          }
        }, 250);
      },
    });
    return () => {
      if (timer) clearTimeout(timer);
      off();
    };
  }, [deedId, myHeroId]);

  const toggle = useCallback(
    async (kind: ReactionKind) => {
      if (!myHeroId) return;
      const on = !mine.includes(kind);
      const nextMine = on ? [...mine, kind] : mine.filter((k) => k !== kind);
      setMine(nextMine);
      if (kind === "support") setSupports((n) => Math.max(0, n + (on ? 1 : -1)));
      else setInspired((n) => Math.max(0, n + (on ? 1 : -1)));
      void (async () => {
        const prev = await readActionState(myHeroId).catch(() => null);
        await writeActionState({
          id: myHeroId,
          updated_at: new Date().toISOString(),
          myReactions: { ...(prev?.myReactions ?? {}), [deedId]: nextMine },
          doneObjectives: prev?.doneObjectives ?? [],
          acceptedChallenges: prev?.acceptedChallenges ?? [],
        });
      })();
      const op = { id: newOpId(), updated_at: new Date().toISOString(), deed_id: deedId, kind, on };
      const ok = await sendReaction(op);
      if (!ok) {
        await enqueueReaction(op);
        setQueued(true);
      } else {
        setQueued(false);
      }
    },
    [deedId, mine, myHeroId],
  );

  const btn = (kind: ReactionKind, label: string, count: number) => {
    const active = mine.includes(kind);
    if (!myHeroId) {
      return (
        <Link
          href={`/login?next=${encodeURIComponent(pathname ?? "/feed")}`}
          className="inline-flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-sm font-bold tracking-wide uppercase"
          style={{
            fontFamily: "var(--mey-font-heading)",
            borderColor: "var(--mey-line-strong)",
            color: "var(--mey-text-muted)",
          }}
          aria-label={`${label} — sign in to ${label.toLowerCase()}`}
        >
          {label} · {formatNumber(count)}
        </Link>
      );
    }
    return (
      <button
        type="button"
        onClick={() => void toggle(kind)}
        aria-pressed={active}
        data-testid={`reaction-${kind}`}
        className="inline-flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-sm font-bold tracking-wide uppercase transition-transform active:scale-95"
        style={{
          fontFamily: "var(--mey-font-heading)",
          borderColor: active ? "var(--mey-text)" : "var(--mey-line-strong)",
          background: active ? "var(--mey-accent)" : "transparent",
          color: active ? "var(--mey-accent-ink)" : "var(--mey-text)",
          boxShadow: active ? "3px 3px 0 rgba(20,6,9,0.9)" : "none",
        }}
      >
        {label} · {formatNumber(count)}
      </button>
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {btn("support", "Support", supports)}
      {btn("inspired", "Inspired", inspired)}
      {queued && (
        <span className="font-mono text-[0.68rem] tracking-widest uppercase" style={{ color: "var(--mey-accent2)" }}>
          Queued offline
        </span>
      )}
      <span className="sr-only">Hero {heroId} — reactions stream live</span>
    </div>
  );
}
