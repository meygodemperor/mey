"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { kickMeyFlush, meyPendingOps } from "@meymatrix/pwa/sync";
import { flushMeyMatrix, newSessionId, submitSession } from "@/lib/offline";
import type { Scenario } from "@/lib/board-types";

/**
 * PracticeLogForm — manual session capture (the offline path too).
 * Online, the row posts straight to /api/sessions. Offline, it
 * queues in IndexedDB with a client id and syncs exactly once when
 * the connection returns — the server deduplicates on that id.
 */
export default function PracticeLogForm({ scenarios }: { scenarios: Scenario[] }) {
  const router = useRouter();
  const [scenarioSlug, setScenarioSlug] = useState(scenarios[0]?.slug ?? "");
  const [customScenario, setCustomScenario] = useState("");
  const [score, setScore] = useState("");
  const [durationMin, setDurationMin] = useState("");
  const [attempts, setAttempts] = useState("1");
  const [hrAvg, setHrAvg] = useState("");
  const [hrMax, setHrMax] = useState("");
  const [playedDate, setPlayedDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [online, setOnline] = useState(true);

  async function refreshPending() {
    const ops = await meyPendingOps().catch(() => []);
    setPending(ops.filter((o) => o.store === "meymatrix-sessions").length);
  }

  useEffect(() => {
    void refreshPending();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const t = setInterval(() => void refreshPending(), 5000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      clearInterval(t);
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    const slug = (customScenario.trim() || scenarioSlug)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!slug) {
      setNote("Pick a scenario (or name the one you ran).");
      setBusy(false);
      return;
    }
    const scoreN = score.trim() === "" ? null : Number(score);
    if (scoreN !== null && (Number.isNaN(scoreN) || scoreN < 0 || scoreN > 100)) {
      setNote("Score must be a number between 0 and 100 — or blank if the scenario does not score.");
      setBusy(false);
      return;
    }
    const playedAt = playedDate ? new Date(`${playedDate}T12:00:00`).toISOString() : new Date().toISOString();
    const result = await submitSession({
      id: newSessionId(),
      updated_at: new Date().toISOString(),
      scenario_slug: slug,
      skill_id: null,
      duration_sec: durationMin.trim() ? Math.round(Number(durationMin) * 60) : null,
      score: scoreN,
      heart_rate_avg: hrAvg.trim() ? Number(hrAvg) : null,
      heart_rate_max: hrMax.trim() ? Number(hrMax) : null,
      attempts: Math.max(1, Math.floor(Number(attempts) || 1)),
      played_at: playedAt,
    });
    setBusy(false);
    setNote(
      result.queued
        ? "Saved on this device — it will sync when you are back in signal. Failure costs nothing, including the connection."
        : "Logged. The board, the trends and the skill derivations pick it up on refresh.",
    );
    setScore("");
    setCustomScenario("");
    void refreshPending();
    if (!result.queued) router.refresh();
  }

  async function syncNow() {
    setBusy(true);
    await flushMeyMatrix(getBrowserClient()).catch(() => undefined);
    kickMeyFlush();
    await refreshPending();
    setBusy(false);
    router.refresh();
  }

  const field = "grid gap-1.5";

  return (
    <div className="grid gap-5">
      <MeyCard className="p-5">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className={field}>
            <MeyLabel htmlFor="pl-scenario">Scenario</MeyLabel>
            <MeySelect
              id="pl-scenario"
              aria-label="Scenario you ran"
              value={scenarioSlug}
              onChange={(e) => setScenarioSlug(e.target.value)}
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </MeySelect>
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-custom">…or name your own</MeyLabel>
            <MeyInput
              id="pl-custom"
              placeholder="Custom scenario name"
              value={customScenario}
              onChange={(e) => setCustomScenario(e.target.value)}
            />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-date">Played on</MeyLabel>
            <MeyInput id="pl-date" type="date" value={playedDate} onChange={(e) => setPlayedDate(e.target.value)} />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-score">Score (0–100)</MeyLabel>
            <MeyInput id="pl-score" inputMode="numeric" placeholder="72" value={score} onChange={(e) => setScore(e.target.value)} />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-duration">Duration (minutes)</MeyLabel>
            <MeyInput id="pl-duration" inputMode="numeric" placeholder="12" value={durationMin} onChange={(e) => setDurationMin(e.target.value)} />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-attempts">Attempts in the run</MeyLabel>
            <MeyInput id="pl-attempts" inputMode="numeric" value={attempts} onChange={(e) => setAttempts(e.target.value)} />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-hr-avg">Heart rate avg (bpm)</MeyLabel>
            <MeyInput id="pl-hr-avg" inputMode="numeric" placeholder="88" value={hrAvg} onChange={(e) => setHrAvg(e.target.value)} />
          </div>
          <div className={field}>
            <MeyLabel htmlFor="pl-hr-max">Heart rate max (bpm)</MeyLabel>
            <MeyInput id="pl-hr-max" inputMode="numeric" placeholder="104" value={hrMax} onChange={(e) => setHrMax(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <MeyButton type="submit" disabled={busy}>
              {busy ? "Logging…" : "Log the run"}
            </MeyButton>
          </div>
          {note && (
            <p role="status" className="text-sm font-medium sm:col-span-2 lg:col-span-3">
              {note}
            </p>
          )}
        </form>
      </MeyCard>

      <MeyCard className="p-5">
        <p className="font-mono text-sm">
          connection: <strong>{online ? "online" : "offline"}</strong> · sessions waiting to sync:{" "}
          <strong style={{ color: "var(--observatory-accent)" }}>{pending ?? "…"}</strong>
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Offline runs queue in IndexedDB with a client id and sync exactly once — the server
          deduplicates on that id, so pressing sync twice never double-counts a run.
        </p>
        <div className="mt-3">
          <MeyButton size="sm" variant="outline" disabled={busy} onClick={() => void syncNow()}>
            {busy ? "Syncing…" : "Sync now"}
          </MeyButton>
        </div>
      </MeyCard>
    </div>
  );
}
