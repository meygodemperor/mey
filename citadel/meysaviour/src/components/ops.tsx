"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import { postJson } from "./post";
import type { Incident, IncidentStatus } from "@/lib/board-types";
import { NEXT_STATUS } from "@/lib/board-types";

const selectStyle = {
  borderColor: "var(--mey-line-strong)",
  background: "var(--mey-surface)",
  color: "var(--mey-text)",
  borderRadius: "0.375rem",
} as React.CSSProperties;
const selectCls = "h-10 w-full border px-3 text-sm outline-none";

export function StatusAdvance({ incident }: { incident: Incident }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = NEXT_STATUS[incident.status];

  async function move(to: string) {
    setBusy(true);
    setError(null);
    const res = await postJson("/api/incidents", { action: "status", id: incident.id, status: to });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {next ? (
        <MeyButton size="sm" variant="secondary" onClick={() => void move(next)} disabled={busy}>
          {busy ? "Moving…" : `Move to ${next}`}
        </MeyButton>
      ) : null}
      {incident.status === "contained" ? (
        <MeyButton size="sm" variant="outline" onClick={() => void move("active")} disabled={busy}>
          Return to active
        </MeyButton>
      ) : null}
      {error ? <span className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</span> : null}
    </span>
  );
}

export function CreateIncidentForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    const fd = new FormData(e.currentTarget);
    const res = await postJson("/api/incidents", {
      title: String(fd.get("title") ?? ""),
      kind: String(fd.get("kind") ?? "other"),
      severity: Number(fd.get("severity") ?? 2),
      area_name: String(fd.get("area_name") ?? ""),
      summary: String(fd.get("summary") ?? ""),
      needs_summary: String(fd.get("needs_summary") ?? ""),
      people_affected: Number(fd.get("people_affected") ?? 0),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone("Incident opened at triaged — assign a team from the Teams board.");
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-2">
        <MeyLabel htmlFor="ci-title">Title</MeyLabel>
        <MeyInput id="ci-title" name="title" required minLength={4} placeholder="e.g. Clinic water outage" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <MeyLabel htmlFor="ci-kind">Kind</MeyLabel>
          <select id="ci-kind" name="kind" className={selectCls} style={selectStyle} defaultValue="medical">
            <option value="flood">Flood</option><option value="storm">Storm</option><option value="fire">Fire</option>
            <option value="earthquake">Earthquake</option><option value="medical">Medical</option>
            <option value="shelter">Shelter</option><option value="heat">Heat</option><option value="other">Other</option>
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="ci-sev">Severity</MeyLabel>
          <select id="ci-sev" name="severity" className={selectCls} style={selectStyle} defaultValue="2">
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="ci-people">People affected</MeyLabel>
          <MeyInput id="ci-people" name="people_affected" type="number" min={0} placeholder="0" />
        </div>
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="ci-area">Area</MeyLabel>
        <MeyInput id="ci-area" name="area_name" placeholder="Town, province" />
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="ci-summary">Summary</MeyLabel>
        <MeyTextarea id="ci-summary" name="summary" rows={2} />
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="ci-needs">Needs</MeyLabel>
        <MeyTextarea id="ci-needs" name="needs_summary" rows={2} />
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Opening…" : "Open incident"}</MeyButton></div>
    </form>
  );
}

export function GdacsSyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function sync() {
    setBusy(true);
    setNote(null);
    const res = await postJson<{ fetched: number; inserted: number }>("/api/gdacs/sync", {});
    setBusy(false);
    if (!res.ok) {
      setNote(res.error ?? "sync failed");
      return;
    }
    setNote(`Feed checked: ${res.data?.fetched ?? 0} alerts parsed, ${res.data?.inserted ?? 0} new candidates queued.`);
    router.refresh();
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <MeyButton variant="secondary" onClick={() => void sync()} disabled={busy}>
        {busy ? "Pulling GDACS feed…" : "Pull GDACS feed"}
      </MeyButton>
      {note ? <span className="text-sm opacity-85">{note}</span> : null}
    </span>
  );
}

export function GdacsDecide({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "accept" | "reject") {
    setBusy(decision);
    setError(null);
    const res = await postJson("/api/gdacs/decide", { id, decision });
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <MeyButton size="sm" onClick={() => void decide("accept")} disabled={busy !== null}>
        {busy === "accept" ? "Accepting…" : "Accept as incident"}
      </MeyButton>
      <MeyButton size="sm" variant="outline" onClick={() => void decide("reject")} disabled={busy !== null}>
        {busy === "reject" ? "Rejecting…" : "Reject"}
      </MeyButton>
      {error ? <span className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</span> : null}
    </span>
  );
}

export function ReviewForm({ incidents }: { incidents: Pick<Incident, "id" | "code" | "title" | "status">[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(false);
    const fd = new FormData(e.currentTarget);
    const res = await postJson("/api/reviews", {
      incident_id: String(fd.get("incident_id") ?? ""),
      effectiveness: Number(fd.get("effectiveness") ?? 0),
      summary: String(fd.get("summary") ?? ""),
      lessons: String(fd.get("lessons") ?? ""),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(true);
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <div className="grid gap-2">
          <MeyLabel htmlFor="rv-incident">Incident</MeyLabel>
          <select id="rv-incident" name="incident_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose an incident</option>
            {incidents.map((i) => (
              <option key={i.id} value={i.id}>{i.code} — {i.title} ({i.status})</option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="rv-eff">Effectiveness (1–5)</MeyLabel>
          <select id="rv-eff" name="effectiveness" className={selectCls} style={selectStyle} defaultValue="4">
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="rv-summary">After-action summary</MeyLabel>
        <MeyTextarea id="rv-summary" name="summary" rows={3} required placeholder="What happened, what the response did, what it cost in effort…" />
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="rv-lessons">Lessons for the next response</MeyLabel>
        <MeyTextarea id="rv-lessons" name="lessons" rows={2} placeholder="What to pre-position, pre-agree, or stop doing…" />
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>Review filed on the public record.</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Filing…" : "File after-action review"}</MeyButton></div>
    </form>
  );
}

export type { IncidentStatus };
