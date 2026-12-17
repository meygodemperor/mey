"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyAcademyCard, MeyButton, MeyCard } from "@meymatrix/ui";
import { GUIDES } from "@/lib/academy-content";
import type { AcademyGuideLine } from "@/lib/board-types";

/**
 * The Academy seat (PLAN §5.4): the guide library on @meymatrix/academy
 * content — read/complete marks, no gating anywhere.
 */
export default function AcademyGuides({ guides, signedIn }: { guides: AcademyGuideLine[]; signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const bodyById = new Map(GUIDES.map((g) => [g.id, g.body]));

  async function mark(guideId: string, patch: { read?: boolean; completed?: boolean }) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/academy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark", guideId, ...patch }),
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "That didn't save.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  return (
    <div className="grid gap-4" data-academy-guides>
      {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {guides.map((g) => {
          const body = bodyById.get(g.id) ?? [];
          const open = openId === g.id;
          return (
            <MeyAcademyCard key={g.id} title={g.title} summary={g.summary} minutes={g.minutes}>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
                {g.completed ? "Completed" : g.read ? "Read" : signedIn ? "Not read yet" : "Sign in to track"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button" aria-expanded={open}
                  onClick={() => { setOpenId(open ? null : g.id); if (!open && signedIn && !g.read) void mark(g.id, { read: true }); }}
                  className="rounded-full border px-3 py-1 text-xs font-semibold"
                  style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}
                >
                  {open ? "Close" : "Read"}
                </button>
                {signedIn && !g.completed && (
                  <MeyButton type="button" size="sm" disabled={busy} onClick={() => void mark(g.id, { completed: true })}>
                    Mark completed
                  </MeyButton>
                )}
                {signedIn && g.completed && (
                  <button type="button" disabled={busy} onClick={() => void mark(g.id, { completed: false })}
                    className="text-xs underline underline-offset-4 disabled:opacity-60" style={{ color: "var(--mey-text-muted)" }}>
                    Undo completion
                  </button>
                )}
              </div>
              {open && (
                <div className="mt-3 grid gap-2 border-t pt-3 text-sm leading-relaxed" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
                  {body.map((block, i) =>
                    block.type === "p" ? (
                      <p key={i}>{block.text}</p>
                    ) : (
                      <ul key={i} className="list-disc pl-5">
                        {block.items.map((item, j) => (<li key={j}>{item}</li>))}
                      </ul>
                    ),
                  )}
                </div>
              )}
            </MeyAcademyCard>
          );
        })}
      </div>
      {!signedIn && (
        <MeyCard className="p-4 text-left text-sm" >
          <span style={{ color: "var(--mey-text-muted)" }}>
            Read freely — <a href="/login?next=/academy" className="underline underline-offset-4">take a seat</a> to save your progress. Nothing here gates anything: anyone can propose, vote and help instantly.
          </span>
        </MeyCard>
      )}
    </div>
  );
}
