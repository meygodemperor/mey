"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeySwitch } from "@meymatrix/ui";
import type { SimConfig } from "@/lib/types";

/**
 * SettingsPanel — simulator behaviour switches + the manual worker run.
 * Secrets are never edited (or shown) here; the server route reports
 * only masked status.
 */
export default function SettingsPanel({ initial }: { initial: SimConfig }) {
  const router = useRouter();
  const [config, setConfig] = useState(initial);
  const [workerResult, setWorkerResult] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function patch(p: Partial<SimConfig>) {
    const next = { ...config, ...p };
    setConfig(next);
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duplicate_webhooks: next.duplicate_webhooks, out_of_order: next.out_of_order }),
    });
    router.refresh();
  }

  async function runWorker() {
    setBusy("worker");
    setWorkerResult(null);
    try {
      const res = await fetch("/api/worker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      const data = await res.json();
      setWorkerResult(
        data.processed === 0
          ? "Worker ran — no capture_failed payments were due."
          : `Worker processed ${data.processed}: ${data.results.map((r: { outcome: string }) => r.outcome).join(", ")}.`,
      );
      router.refresh();
    } catch {
      setWorkerResult("Worker run failed — see the server log.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <MeyCard className="grid gap-4 p-5">
        <h2 className="font-heading text-xl font-semibold">Simulator behaviour</h2>
        <label className="flex items-start justify-between gap-4">
          <span>
            <span className="block font-semibold">Duplicate every webhook</span>
            <span className="mt-0.5 block text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Each event is delivered twice. The second delivery is deduped by event id — watch the Webhooks log.
            </span>
          </span>
          <MeySwitch checked={config.duplicate_webhooks} onCheckedChange={(v) => patch({ duplicate_webhooks: v })} aria-label="Duplicate every webhook" />
        </label>
        <label className="flex items-start justify-between gap-4 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
          <span>
            <span className="block font-semibold">Deliver settled out of order</span>
            <span className="mt-0.5 block text-sm" style={{ color: "var(--mey-text-muted)" }}>
              On capture, the simulator sends <code className="font-mono">payment.settled</code> before{" "}
              <code className="font-mono">payment.captured</code>. The early settle is ignored, then replayed and
              applied.
            </span>
          </span>
          <MeySwitch checked={config.out_of_order} onCheckedChange={(v) => patch({ out_of_order: v })} aria-label="Deliver settled out of order" />
        </label>
      </MeyCard>

      <MeyCard className="grid content-start gap-4 p-5">
        <h2 className="font-heading text-xl font-semibold">Retry worker</h2>
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Failed captures retry with exponential backoff (55s · 2<sup>attempts</sup>) from the worker route —
          Vercel Cron runs it daily, and this button runs it now, forced.
        </p>
        <div>
          <MeyButton disabled={busy !== null} onClick={runWorker}>
            {busy === "worker" ? "Running worker…" : "Run worker now"}
          </MeyButton>
        </div>
        {workerResult ? (
          <p className="border p-3 font-mono text-sm" style={{ borderColor: "var(--mey-line-strong)" }} role="status">{workerResult}</p>
        ) : null}
      </MeyCard>
    </div>
  );
}
