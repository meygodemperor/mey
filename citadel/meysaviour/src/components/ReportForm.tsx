"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import { newReportId, submitReport, type ReportPayload } from "@/lib/offline";
import { kickMeyFlush } from "@meymatrix/pwa/sync";

/**
 * Public incident report — filed immediately when online; queued in the
 * IndexedDB outbox when offline and synced on reconnect (idempotent on
 * client_report_id server-side). Coordinates are optional: a named area
 * is enough for triage to start.
 */
export default function ReportForm() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const sync = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) kickMeyFlush();
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const fd = new FormData(e.currentTarget);
    const numOrNull = (key: string) => {
      const v = String(fd.get(key) ?? "").trim();
      if (!v) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const payload: ReportPayload = {
      title: String(fd.get("title") ?? "").trim(),
      kind: String(fd.get("kind") ?? "other"),
      severity: Math.min(5, Math.max(1, Number(fd.get("severity") ?? 2) || 2)),
      area_name: String(fd.get("area_name") ?? "").trim(),
      summary: String(fd.get("summary") ?? "").trim(),
      needs_summary: String(fd.get("needs_summary") ?? "").trim(),
      people_affected: Math.max(0, Number(fd.get("people_affected") ?? 0) || 0),
      reporter_label: String(fd.get("reporter_label") ?? "").trim() || "Public report",
      lat: numOrNull("lat"),
      lng: numOrNull("lng"),
    };
    const result = await submitReport({ id: newReportId(), updated_at: new Date().toISOString(), payload });
    setBusy(false);
    if (result.queued) {
      setNotice("You are offline — this report is saved on this device and will file itself when you reconnect.");
      e.currentTarget.reset();
    } else if (result.ok) {
      setNotice("Report filed. A coordinator triages every report in the open on the Ops board.");
      e.currentTarget.reset();
    } else {
      setError("The report could not be sent. Check the fields and try again.");
    }
  }

  const selectCls =
    "h-10 w-full border px-3 text-sm outline-none focus:ring-2";
  const selectStyle = {
    borderColor: "var(--mey-line-strong)",
    background: "var(--mey-surface)",
    color: "var(--mey-text)",
    borderRadius: "0.375rem",
    ["--tw-ring-color" as string]: "var(--mey-ring)",
  } as React.CSSProperties;

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <p className="m-0 text-sm opacity-80">
        {online
          ? "File straight to the triage queue — no account needed."
          : "Offline now: reports save on this device and sync automatically when a connection returns."}
      </p>
      <div className="grid gap-2">
        <MeyLabel htmlFor="r-title">What is happening?</MeyLabel>
        <MeyInput id="r-title" name="title" required minLength={4} placeholder="e.g. Street flooded, two houses cut off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <MeyLabel htmlFor="r-kind">Kind</MeyLabel>
          <select id="r-kind" name="kind" className={selectCls} style={selectStyle} defaultValue="flood">
            <option value="flood">Flood</option>
            <option value="storm">Storm</option>
            <option value="fire">Fire</option>
            <option value="earthquake">Earthquake</option>
            <option value="medical">Medical</option>
            <option value="shelter">Shelter</option>
            <option value="heat">Heat</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="r-severity">Severity (1–5)</MeyLabel>
          <select id="r-severity" name="severity" className={selectCls} style={selectStyle} defaultValue="2">
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
                {n === 1 ? " — minor" : n === 3 ? " — serious" : n === 5 ? " — critical" : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="r-people">People affected (approx.)</MeyLabel>
          <MeyInput id="r-people" name="people_affected" type="number" min={0} placeholder="0" />
        </div>
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="r-area">Area</MeyLabel>
        <MeyInput id="r-area" name="area_name" placeholder="e.g. Khayelitsha, Cape Town" />
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="r-summary">What you can see</MeyLabel>
        <MeyTextarea id="r-summary" name="summary" rows={3} placeholder="Water level, roads closed, who is waiting for help…" />
      </div>
      <div className="grid gap-2">
        <MeyLabel htmlFor="r-needs">What is needed most?</MeyLabel>
        <MeyTextarea id="r-needs" name="needs_summary" rows={2} placeholder="e.g. Boats, blankets, a bowser…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <MeyLabel htmlFor="r-reporter">Your name or role (shown to coordinators)</MeyLabel>
          <MeyInput id="r-reporter" name="reporter_label" placeholder="e.g. Ward committee member" />
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="r-lat">Latitude (optional)</MeyLabel>
          <MeyInput id="r-lat" name="lat" type="number" step="any" placeholder="-33.92" />
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="r-lng">Longitude (optional)</MeyLabel>
          <MeyInput id="r-lng" name="lng" type="number" step="any" placeholder="18.42" />
        </div>
      </div>
      {notice ? (
        <p role="status" className="m-0 border p-3 text-sm" style={{ borderColor: "var(--mey-success)", borderRadius: "0.375rem" }}>
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="m-0 border p-3 text-sm" style={{ borderColor: "var(--mey-danger)", borderRadius: "0.375rem" }}>
          {error}
        </p>
      ) : null}
      <div>
        <MeyButton type="submit" disabled={busy}>
          {busy ? "Filing…" : online ? "File report" : "Save report on this device"}
        </MeyButton>
      </div>
    </form>
  );
}
