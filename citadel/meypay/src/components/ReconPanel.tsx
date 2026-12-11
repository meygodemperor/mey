"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyLabel, MeyTable, MeyTextarea } from "@meymatrix/ui";
import type { Payment, ReconException } from "@/lib/types";
import { formatMoney } from "@/lib/format";

/**
 * ReconPanel — upload (or paste) a settlement CSV and run the
 * reconciliation job against the ledger. The demo file is built from
 * the settled payments on screen with three planted faults: one
 * amount mismatch, one duplicate line, one unknown payment id.
 */
export default function ReconPanel({ settled }: { settled: Payment[] }) {
  const router = useRouter();
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ matched: number; exceptions: ReconException[]; lineCount: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function demoCsv(): string {
    const lines = ["payment_id,amount_cents,currency"];
    settled.slice(0, 2).forEach((p) => lines.push(`${p.id},${p.captured_cents},${p.currency}`));
    if (settled[0]) lines.push(`${settled[0].id},${settled[0].captured_cents - 100},${settled[0].currency}`); // mismatch
    if (settled[1]) lines.push(`${settled[1].id},${settled[1].captured_cents},${settled[1].currency}`); // duplicate
    lines.push(`99999999-9999-4999-8999-999999999999,12345,USD`); // missing in ledger
    return lines.join("\n") + "\n";
  }

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/recon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: "settlement_upload.csv", csv }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Reconciliation failed.");
      setResult({
        matched: data.run.matched,
        exceptions: data.exceptions as ReconException[],
        lineCount: data.run.line_count,
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reconciliation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-64 flex-1 gap-1.5">
          <MeyLabel htmlFor="mp-recon-file">Settlement CSV file</MeyLabel>
          <input
            ref={fileRef}
            id="mp-recon-file"
            type="file"
            accept=".csv,text/csv"
            className="font-mono text-xs"
            style={{ color: "var(--mey-text-muted)" }}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setCsv(await f.text());
            }}
          />
        </div>
        <MeyButton type="button" variant="secondary" onClick={() => setCsv(demoCsv())}>
          Load demo file with planted errors
        </MeyButton>
        <a href="/api/recon?download=sample" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
          Download exact sample CSV ↓
        </a>
      </div>

      <div className="grid gap-1.5">
        <MeyLabel htmlFor="mp-recon-csv">…or paste the file (payment_id,amount_cents,currency)</MeyLabel>
        <div className="font-mono text-xs">
          <MeyTextarea id="mp-recon-csv" rows={7} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={"payment_id,amount_cents,currency\n…"} />
        </div>
      </div>

      {error ? (
        <p className="border p-3 font-mono text-sm" style={{ borderColor: "var(--mey-danger)", color: "var(--mey-danger)" }} role="alert">{error}</p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <MeyButton type="button" size="lg" disabled={busy || !csv.trim()} onClick={run}>
          {busy ? "Reconciling…" : "Run reconciliation job"}
        </MeyButton>
      </div>

      {result ? (
        <MeyCard className="grid gap-4 p-5">
          <p className="font-mono text-sm" role="status">
            {result.lineCount} lines · <strong>{result.matched} matched</strong> ·{" "}
            <strong style={{ color: result.exceptions.length ? "var(--mey-danger)" : undefined }}>{result.exceptions.length} exceptions</strong>
          </p>
          {result.exceptions.length ? (
            <MeyTable
              caption="Reconciliation exceptions from this run"
              columns={[
                { key: "kind", label: "Kind" },
                { key: "payment", label: "Payment" },
                { key: "ledger", label: "Ledger" },
                { key: "file", label: "File" },
                { key: "detail", label: "Detail" },
              ]}
              rows={result.exceptions.map((x) => ({
                kind: x.kind.replaceAll("_", " "),
                payment: x.payment_id ? (
                  <Link href={`/payments/${x.payment_id}`} style={{ color: "var(--mey-accent)" }}>{x.provider_ref.slice(0, 8)}…</Link>
                ) : (
                  x.provider_ref.slice(0, 8) + "…"
                ),
                ledger: x.expected_cents !== null ? formatMoney(x.expected_cents) : "—",
                file: x.file_cents !== null ? formatMoney(x.file_cents) : "—",
                detail: x.detail,
              }))}
            />
          ) : (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>Clean run — every line matched the ledger.</p>
          )}
        </MeyCard>
      ) : null}
    </div>
  );
}
