"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import type { SquadDetailData } from "@/lib/board-types";

/**
 * SquadRoom — the squad detail page's working parts: join/leave,
 * captain transfer/archive (confirm), and the member-only thread
 * with realtime posts.
 */
export default function SquadRoom({ data }: { data: SquadDetailData }) {
  const router = useRouter();
  const { squad } = data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmStep, setConfirmStep] = useState<null | "ask" | "transfer" | "archive">(null);
  const [body, setBody] = useState("");
  const [channelSuffix] = useState(() => Math.random().toString(36).slice(2, 8));

  useEffect(() => {
    if (!data.isMember) return;
    const sb = getBrowserClient();
    const unsubscribe = subscribeTableChanges(sb, {
      table: "meyvanguard_squad_posts",
      channelName: `meyvanguard-squad-${squad.id}-${channelSuffix}`,
      onEvent: (change) => {
        if (change.record.squad_id === squad.id) router.refresh();
      },
    });
    return unsubscribe;
  }, [squad.id, data.isMember, router, channelSuffix]);

  async function act(payload: Record<string, unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/squads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "That didn't land.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't land.");
      return false;
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const full = squad.openSlots <= 0 && !data.isMember;

  return (
    <div className="grid gap-4" data-squad-room>
      <MeyCard className="p-5 text-left sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
              {squad.wardName || "Ward"} · {squad.corps || "Corps"} · Captain {squad.leaderName}
            </p>
            <h3 className="mt-1 text-xl font-bold" style={{ color: "var(--mey-text)" }}>{squad.name}</h3>
            <p className="mt-1 max-w-xl text-sm" style={{ color: "var(--mey-text-muted)" }}>{squad.purpose}</p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>Looking for: {squad.lookingFor}</p>
            <p className="mt-1 font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
              {squad.members}/{squad.targetSize} in · {squad.openSlots} open slot{squad.openSlots === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {squad.isCaptain ? (
              confirmStep === null ? (
                <button type="button" disabled={busy} onClick={() => setConfirmStep("ask")}
                  className="rounded-full border px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                  style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}>
                  Step down as captain
                </button>
              ) : (
                <span className="flex flex-wrap items-center justify-end gap-2 text-xs">
                  <span style={{ color: "var(--mey-text-muted)" }}>Hand over or archive?</span>
                  <button type="button" disabled={busy} onClick={() => void act({ action: "captain-leave", squadId: squad.id, strategy: "transfer" }).then((ok) => { if (ok) setConfirmStep(null); })}
                    className="rounded-full px-3 py-1 font-semibold text-white disabled:opacity-60" style={{ background: "var(--dir-accent, #22e06a)" }}>
                    Transfer captain
                  </button>
                  <button type="button" disabled={busy} onClick={() => void act({ action: "captain-leave", squadId: squad.id, strategy: "archive" }).then((ok) => { if (ok) setConfirmStep(null); })}
                    className="rounded-full border px-3 py-1 font-semibold disabled:opacity-60" style={{ borderColor: "var(--mey-danger)", color: "var(--mey-danger)" }}>
                    Archive Squad
                  </button>
                  <button type="button" disabled={busy} onClick={() => setConfirmStep(null)} className="underline underline-offset-4">Stay</button>
                </span>
              )
            ) : data.isMember ? (
              <button type="button" disabled={busy} onClick={() => void act({ action: "leave", squadId: squad.id })}
                className="rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                style={{ border: "1px solid var(--dir-accent, #22e06a)", color: "var(--dir-accent, #22e06a)" }}>
                Hand raised ✓ — step down
              </button>
            ) : (
              <button type="button" disabled={busy || full} onClick={() => void act({ action: "join", squadId: squad.id })}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                style={{ background: "var(--dir-accent, #22e06a)" }}>
                {full ? "Squad full" : "Squad up"}
              </button>
            )}
            {squad.archived && <span className="font-mono text-[11px]" style={{ color: "var(--mey-danger)" }}>Archived</span>}
          </div>
        </div>
        {error && <p role="alert" className="mt-2 text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "var(--mey-text-muted)" }}>Members · {data.members.length}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {data.members.map((m) => (
            <li key={m.heroId} className="rounded-full border px-3 py-1 text-xs" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}>
              {m.name} <span className="font-mono" style={{ color: "var(--mey-text-muted)" }}>· {m.rank}{m.isCaptain ? " · captain" : ""}</span>
            </li>
          ))}
        </ul>
      </MeyCard>

      <MeyCard className="p-5 text-left sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
          Squad thread · member-only
        </p>
        {data.isMember ? (
          <>
            {data.posts.length === 0 ? (
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>Quiet so far. First post sets the rota.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {data.posts.map((p) => (
                  <li key={p.id} className="text-sm">
                    <strong style={{ color: "var(--mey-text)" }}>{p.heroName}</strong>{" "}
                    <span style={{ color: "var(--mey-text-muted)" }}>{p.body}</span>
                  </li>
                ))}
              </ul>
            )}
            <form className="mt-4 flex gap-2" onSubmit={(e) => {
              e.preventDefault();
              if (!body.trim()) return;
              void act({ action: "post", squadId: squad.id, body: body.trim() }).then((ok) => { if (ok) setBody(""); });
            }}>
              <MeyInput value={body} onChange={(e) => setBody(e.target.value)} placeholder="Post to the Squad…" aria-label="Squad post" className="flex-1" />
              <MeyButton type="submit" size="sm" disabled={busy || !body.trim()}>Post</MeyButton>
            </form>
          </>
        ) : (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Threads are member-only.{" "}
            <Link href="/login?next=/call" className="underline underline-offset-4">Take a seat</Link> and squad up to read and post.
          </p>
        )}
      </MeyCard>
    </div>
  );
}
