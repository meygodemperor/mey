"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyOpportunityCard, MeyRespondControl, MeySelect } from "@meymatrix/ui";
import { nextStatuses, type OpportunityStatus } from "@meymatrix/works";
import type { OpportunityDetailData } from "@/lib/board-types";

export default function OpportunityDetailView({ data }: { data: OpportunityDetailData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updateBody, setUpdateBody] = useState("");
  const [spawnTitle, setSpawnTitle] = useState("");
  const o = data.opportunity;

  async function act(body: Record<string, unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "That didn't take — try again.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't take — try again.");
      return false;
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const finished = o.status === "done" || o.status === "closed";

  return (
    <div className="grid gap-4">
      <MeyOpportunityCard
        title={o.title}
        kindLabel={o.kind}
        placeLabel={o.placeLabel || o.agencyName || undefined}
        statusLabel={o.status.replace("_", " ")}
        urgencyLabel={o.urgency === "now" ? "urgent" : o.urgency === "soon" ? "soon" : undefined}
      >
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{o.detail}</p>
        <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Asked by {o.requesterName} · {o.createdLabel}
          {o.neededBy ? ` · needed by ${new Date(o.neededBy).toLocaleDateString("en-ZA")}` : ""}
        </p>
        {o.responders.length > 0 && (
          <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Helping: {o.responders.map((r) => `${r.name}${r.role === "owner" ? " (driving it)" : ""}`).join(", ")}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {data.signedIn && !finished && (
            <MeyRespondControl
              responded={o.isResponder}
              disabled={busy}
              onToggle={(next) => { void act(next ? { action: "respond", opportunityId: o.id } : { action: "leave", opportunityId: o.id }); }}
            />
          )}
          {(o.mine || o.iAmOwner) && o.status !== "closed" && (
            <label className="flex items-center gap-2 text-xs" style={{ color: "var(--mey-text-muted)" }}>
              Move to
              <MeySelect
                aria-label="Move opportunity to a new status"
                defaultValue={o.status}
                disabled={busy}
                onChange={(e) => { void act({ action: "set-status", opportunityId: o.id, status: e.target.value }); }}
              >
                <option value={o.status}>{o.status.replace("_", " ")} (now)</option>
                {nextStatuses(o.status as OpportunityStatus).filter((s) => s !== o.status).map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </MeySelect>
            </label>
          )}
          {o.sourceIssueSlug && (
            <Link href={`/council?issue=${o.sourceIssueSlug}`} className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>
              Council matter: {o.sourceIssueTitle}
            </Link>
          )}
        </div>
      </MeyOpportunityCard>

      {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}

      <MeyCard className="p-5 text-left sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
          Thread · {data.updates.length} update{data.updates.length === 1 ? "" : "s"}
        </p>
        {data.updates.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing yet — the first update sets it moving.</p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {data.updates.map((u) => (
              <li key={u.id} className="text-sm">
                <strong style={{ color: "var(--mey-text)" }}>{u.heroName}</strong>{" "}
                <span style={{ color: "var(--mey-text-muted)" }}>{u.body}</span>
              </li>
            ))}
          </ul>
        )}
        {data.signedIn ? (
          <form className="mt-3 flex gap-2" onSubmit={(e) => {
            e.preventDefault();
            if (!updateBody.trim()) return;
            void act({ action: "post-update", opportunityId: o.id, body: updateBody.trim() }).then((ok) => { if (ok) setUpdateBody(""); });
          }}>
            <MeyInput value={updateBody} onChange={(e) => setUpdateBody(e.target.value)} placeholder="Update the thread…" aria-label="Thread update" className="flex-1" />
            <MeyButton type="submit" size="sm" disabled={busy || !updateBody.trim()}>Post</MeyButton>
          </form>
        ) : (
          <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            <Link href={`/login?next=/call/${o.id}`} className="underline underline-offset-4">Take a seat</Link> to join the thread.
          </p>
        )}
      </MeyCard>

      {data.signedIn && !o.sourceIssueSlug && !finished && (
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Something collective arose?</p>
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Helping needs no vote — but if this needs a collective decision (money, direction, a mandate), spin it up as a Council matter. Helpers on this Call carry real stake in that vote.
          </p>
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => {
            e.preventDefault();
            void act({ action: "spawn-matter", opportunityId: o.id, title: spawnTitle.trim() || undefined });
          }}>
            <label className="grid min-w-56 flex-1 gap-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
              Matter title (optional)
              <MeyInput value={spawnTitle} onChange={(e) => setSpawnTitle(e.target.value)} placeholder={o.title} aria-label="Matter title" />
            </label>
            <MeyButton type="submit" size="sm" disabled={busy}>Open the Council matter</MeyButton>
          </form>
        </MeyCard>
      )}
    </div>
  );
}
