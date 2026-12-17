"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyOpportunityCard, MeyRespondControl, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { nextStatuses, type OpportunityStatus } from "@meymatrix/works";
import type { OpportunityLine } from "@/lib/board-types";

const KIND_LABEL: Record<string, string> = {
  "help-request": "Help requested",
  task: "Task",
  concern: "Concern raised",
};

const FILTERS = ["all", "open", "claimed", "in_progress", "done"] as const;

export default function OpportunityBoard({
  opportunities,
  agencies,
  signedIn,
}: {
  opportunities: OpportunityLine[];
  agencies: { id: string; name: string }[];
  signedIn: boolean;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ kind: "concern", title: "", detail: "", urgency: "normal", place: "", agencyId: "" });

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

  const shown = opportunities.filter((o) => filter === "all" || o.status === filter);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter opportunities by status">
        {FILTERS.map((f) => (
          <button
            key={f} type="button" aria-pressed={filter === f} disabled={busy}
            onClick={() => setFilter(f)}
            className="rounded-full px-3 py-1 text-xs font-semibold capitalize disabled:opacity-60"
            style={filter === f
              ? { background: "var(--mey-text)", color: "var(--mey-bg)" }
              : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
          >
            {f === "all" ? "All" : f.replace("_", " ")}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}

      <div className="grid gap-3">
        {shown.length === 0 && (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No opportunities here right now. Raise the first need below — helping never waits for a vote.
          </p>
        )}
        {shown.map((o) => (
          <MeyOpportunityCard
            key={o.id}
            title={o.title}
            kindLabel={KIND_LABEL[o.kind] ?? o.kind}
            placeLabel={o.placeLabel || o.agencyName || undefined}
            statusLabel={o.status.replace("_", " ")}
            urgencyLabel={o.urgency === "now" ? "urgent" : o.urgency === "soon" ? "soon" : undefined}
            href={`/call/${o.id}`}
          >
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{o.detail}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
              Asked by {o.requesterName} · {o.createdLabel}
              {o.responders.length > 0 ? ` · helping: ${o.responders.map((r) => r.name).join(", ")}` : " · no-one yet — be the first"}
              {o.neededBy ? ` · needed by ${new Date(o.neededBy).toLocaleDateString("en-ZA")}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {signedIn && o.status !== "done" && o.status !== "closed" && (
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
                    aria-label={`Move ${o.title} to a new status`}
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
              <Link href={`/call/${o.id}`} className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>Open thread</Link>
            </div>
          </MeyOpportunityCard>
        ))}
      </div>

      {signedIn ? (
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Raise a need</p>
          <form className="mt-3 grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            void act({ action: "create", ...form }).then((ok) => {
              if (ok) setForm({ kind: "concern", title: "", detail: "", urgency: "normal", place: "", agencyId: "" });
            });
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="opp-title">What's needed?</MeyLabel>
                <MeyInput id="opp-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Burst pipe at the school gate" required />
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="opp-kind">Kind</MeyLabel>
                <MeySelect id="opp-kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  <option value="help-request">Help requested</option>
                  <option value="task">A task to do</option>
                  <option value="concern">A concern raised</option>
                </MeySelect>
              </div>
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="opp-detail">The detail, plainly</MeyLabel>
              <MeyTextarea id="opp-detail" rows={3} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} placeholder="Where, when, what would help look like?" required />
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="opp-place">Place (suburb · city · province)</MeyLabel>
                <MeyInput id="opp-place" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} placeholder="Observatory · Cape Town · Western Cape" />
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="opp-agency">Agency (optional)</MeyLabel>
                <MeySelect id="opp-agency" value={form.agencyId} onChange={(e) => setForm({ ...form, agencyId: e.target.value })}>
                  <option value="">No Agency linked</option>
                  {agencies.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="opp-urgency">Urgency</MeyLabel>
                <MeySelect id="opp-urgency" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
                  <option value="normal">Normal</option>
                  <option value="soon">Soon</option>
                  <option value="now">Now</option>
                </MeySelect>
              </div>
              <MeyButton type="submit" size="sm" disabled={busy}>Raise it</MeyButton>
            </div>
            <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
              No vote is needed to help. If something collective arises from this, it can spin up a Council matter from the thread.
            </p>
          </form>
        </MeyCard>
      ) : (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/call" className="underline underline-offset-4">Take a seat</Link> to raise a need or answer one.
        </p>
      )}
    </div>
  );
}
