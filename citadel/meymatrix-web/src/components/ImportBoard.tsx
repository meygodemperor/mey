"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyTag } from "@meymatrix/ui";
import type { ImportRow } from "@/lib/board-types";

const DEMO_CSV = [
  "scenario,score,duration_sec,heart_rate_avg,heart_rate_max,attempts,played_at",
  "night-route,88,700,86,98,2,2026-12-15T19:04:00",
  "target-range-101,90,540,88,100,2,2026-12-15T19:40:00",
  "breathing-room,85,380,72,81,1,2026-12-16T08:10:00",
  "night-route,92,680,84,95,2,2026-12-16T19:22:00",
  "target-range-101,93,530,87,99,1,2026-12-16T20:05:00",
  "breathing-room,88,370,70,79,1,2026-12-17T08:10:00",
  "night-route,95,660,82,93,1,2026-12-17T19:31:00",
].join("\n");

/**
 * ImportBoard — the session import job, in the open: upload to
 * storage (queued), then the parse job reads the file and reports
 * exactly what it recognised, skipped and ignored. The demo button
 * generates a sample CSV in the browser and runs the same job.
 */
export default function ImportBoard({ imports }: { imports: ImportRow[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  async function runJob(file: File) {
    setBusy("Uploading…");
    setNote(null);
    setDetail(null);
    const form = new FormData();
    form.append("file", file);
    const up = await fetch("/api/imports", { method: "POST", body: form });
    const upJson = (await up.json().catch(() => ({}))) as Record<string, unknown>;
    if (!up.ok) {
      setBusy(null);
      setNote(`Upload failed: ${String(upJson.error ?? up.status)}`);
      return;
    }
    const imp = upJson.import as { id: string; file_name: string };
    setBusy("Parsing…");
    const parsed = await fetch("/api/imports/parse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ importId: imp.id }),
    });
    const pj = (await parsed.json().catch(() => ({}))) as Record<string, unknown>;
    setBusy(null);
    if (!parsed.ok) {
      setNote(`Parse failed for ${imp.file_name}: ${String(pj.error ?? parsed.status)}`);
      router.refresh();
      return;
    }
    const inserted = Number(pj.inserted ?? 0);
    const skipped = Number(pj.skipped ?? 0);
    const ignored = (pj.columnsIgnored as string[] | undefined) ?? [];
    setNote(
      `Parsed ${imp.file_name} as ${String(pj.format)}: ${inserted} session row${inserted === 1 ? "" : "s"} landed, ${skipped} skipped.` +
        (ignored.length ? ` Ignored columns: ${ignored.join(", ")}.` : ""),
    );
    const reasons = (pj.skipReasons as string[] | undefined) ?? [];
    if (reasons.length) setDetail(reasons.join(" · "));
    router.refresh();
  }

  return (
    <div className="grid gap-5">
      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-semibold uppercase">Hand the headset export over</h2>
        <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          CSV or JSON — VR training apps, simulator exports, a spreadsheet you kept honest.
          The parser recognises <strong>scenario, score, duration, heart rate, attempts, played-at
          and skill</strong> columns (common spellings like <em>level</em>, <em>bpm</em> or{" "}
          <em>duration_sec</em> included). Anything else is reported as ignored, rows without a
          scenario are skipped by name, and scores outside 0–100 are refused with the reason.
          Re-importing the same file adds nothing twice.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.json,.txt,text/csv,application/json"
            className="hidden"
            data-testid="import-file"
            aria-label="Headset export file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void runJob(f);
              e.target.value = "";
            }}
          />
          <MeyButton disabled={busy !== null} onClick={() => fileRef.current?.click()}>
            {busy ?? "Upload a session export"}
          </MeyButton>
          <MeyButton
            variant="outline"
            disabled={busy !== null}
            onClick={() => void runJob(new File([DEMO_CSV], "meymatrix-demo-export.csv", { type: "text/csv" }))}
          >
            Use the demo export
          </MeyButton>
          <MeyTag variant="secondary">CSV · JSON · ≤2MB</MeyTag>
        </div>
        {note && (
          <p role="status" className="mt-3 text-sm font-medium">
            {note}
          </p>
        )}
        {detail && (
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            {detail}
          </p>
        )}
      </MeyCard>

      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-semibold uppercase">Import ledger</h2>
        {imports.length ? (
          <div className="mt-3 grid gap-2">
            {imports.map((imp) => (
              <div
                key={imp.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2"
                style={{ borderColor: "var(--mey-line)" }}
              >
                <span className="text-sm font-semibold">{imp.file_name}</span>
                <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {imp.format} · {imp.status} · {imp.rows_ok} ok / {imp.rows_skipped} skipped
                </span>
                {imp.error && (
                  <span className="w-full font-mono text-xs" style={{ color: "var(--mey-danger)" }}>
                    {imp.error}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No imports yet. The first file you hand over starts the ledger — and moves the
            skill levels that are derived from it.
          </p>
        )}
      </MeyCard>
    </div>
  );
}
