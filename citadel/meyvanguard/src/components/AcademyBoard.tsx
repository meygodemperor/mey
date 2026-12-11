"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyCard } from "@meymatrix/ui";
import type { AcademyData } from "@/lib/board-types";

/**
 * AcademyBoard — the six modules with durations, unlock ranks and
 * persisted per-hero progress. Start writes started_at, Complete
 * writes completed_at; modules unlock sequentially (the previous
 * module must be complete). Signed-out, the board shows the seeded
 * demo hero's real progress rows and buttons lead to the seat.
 */
export default function AcademyBoard({ data }: { data: AcademyData }) {
  const router = useRouter();
  const [busyN, setBusyN] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(moduleN: string, action: "start" | "complete") {
    setBusyN(moduleN);
    setError(null);
    try {
      const res = await fetch("/api/academy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleN, action }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "Progress didn't save — try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Progress didn't save — try again.");
    } finally {
      setBusyN(null);
      router.refresh();
    }
  }

  return (
    <div data-academy-board>
      <div className="grid gap-3">
        {data.modules.map((m) => {
          const busy = busyN === m.n;
          return (
            <MeyCard key={m.id} className="flex items-center gap-4 p-4 text-left sm:gap-5 sm:p-5">
              <span className="w-6 shrink-0 font-mono text-sm" style={{ color: "var(--dir-accent, #ffe600)" }} aria-hidden>
                {m.n}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h3 className="text-sm font-semibold sm:text-base" style={{ color: "var(--mey-text)" }}>
                    {m.title}
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
                    {m.minutes} min
                  </span>
                </div>
                <p className="mt-0.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {m.body}
                </p>
                <div
                  className="mt-3 h-1 overflow-hidden rounded-full"
                  style={{ background: "color-mix(in srgb, var(--mey-text) 14%, transparent)" }}
                  role="progressbar"
                  aria-valuenow={m.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${m.title}: ${m.pct}% complete`}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{ width: `${m.pct}%`, background: "var(--dir-accent, #ffe600)" }}
                  />
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--mey-text-muted)" }}>
                  {m.unlock}
                </span>
                {m.state === "locked" ? (
                  <span
                    className="rounded-full border px-4 py-1.5 text-xs font-semibold"
                    style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
                    aria-disabled
                  >
                    Locked
                  </span>
                ) : m.state === "done" ? (
                  data.signedIn ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void act(m.n, "start")}
                      className="rounded-full border px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                      style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
                    >
                      Revisit
                    </button>
                  ) : (
                    <Link
                      href="/login?next=/academy"
                      className="rounded-full border px-4 py-1.5 text-xs font-semibold"
                      style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
                    >
                      Revisit
                    </Link>
                  )
                ) : data.signedIn ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void act(m.n, m.state === "active" ? "complete" : "start")}
                    className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                    style={{ background: "var(--dir-accent, #ffe600)" }}
                  >
                    {busy ? "Saving…" : m.state === "active" ? "Complete" : "Start"}
                  </button>
                ) : (
                  <Link
                    href="/login?next=/academy"
                    className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                    style={{ background: "var(--dir-accent, #ffe600)" }}
                  >
                    {m.state === "active" ? "Complete" : "Start"}
                  </Link>
                )}
              </div>
            </MeyCard>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      {!data.signedIn && (
        <p className="mt-3 text-center text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Board shows Nomsa&apos;s path.{" "}
          <Link href="/login?next=/academy" className="underline underline-offset-4">
            Take a seat
          </Link>{" "}
          to start your own.
        </p>
      )}
    </div>
  );
}
