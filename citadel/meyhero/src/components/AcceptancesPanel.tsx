"use client";

/**
 * AcceptancesPanel (fire seat, signed-in): run the campaign funnel.
 * Accept → creates the applicant's hero profile (route handler) and stamps
 * the application; the new hero appears on the board the moment they earn
 * their first verified deed.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { timeAgo } from "@/lib/rank";
import type { ApplicationRow } from "@/lib/types";

export default function AcceptancesPanel({ applications }: { applications: ApplicationRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(id: string, action: "accept" | "decline") {
    setBusyId(id);
    setError(null);
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, application_id: id }),
    }).catch(() => null);
    setBusyId(null);
    if (!res || !res.ok) {
      const msg = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : "network failure";
      setError(msg ?? "Couldn't run that acceptance.");
      return;
    }
    router.refresh();
  }

  if (applications.length === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        The funnel is quiet — no pending applications right now.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      {applications.map((a) => (
        <MeyCard key={a.id} className="p-4 text-left">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold" style={{ color: "var(--mey-text)" }}>
              {a.name || a.email}
              {a.handle ? <span className="font-normal" style={{ color: "var(--mey-text-muted)" }}> · {a.handle}</span> : null}
            </span>
            <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
              {a.kind} · {a.path} · {timeAgo(a.created_at)}
            </span>
          </div>
          <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            {a.email}
            {a.city ? ` · ${a.city}` : ""}
          </p>
          {a.message && (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {a.message}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <MeyButton size="sm" disabled={busyId === a.id} onClick={() => void act(a.id, "accept")}>
              {busyId === a.id ? "Accepting…" : "Accept — create hero profile"}
            </MeyButton>
            <MeyButton size="sm" variant="outline" disabled={busyId === a.id} onClick={() => void act(a.id, "decline")}>
              Decline
            </MeyButton>
          </div>
        </MeyCard>
      ))}
    </div>
  );
}
