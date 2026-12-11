import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/db";

/**
 * POST /api/recon — the reconciliation job.
 * Body: { filename?, csv } where csv lines are
 *   payment_id,amount_cents,currency   (header optional)
 * Every line is matched against the ledger's captured amount for
 * payments that have settled. Exceptions recorded, never silently
 * dropped: duplicate (same id twice in the file), missing_in_ledger
 * (id unknown to us), amount_mismatch (file ≠ captured), and
 * missing_in_file (settled with us, absent from the file).
 * GET ?download=sample returns a settlement CSV built from our settled
 * payments — the exact file a provider would send.
 */

const SETTLED_STATES = ["settled", "paid_out", "disputed"];

function parseCsv(csv: string): { paymentId: string; amountCents: number; currency: string }[] {
  const out: { paymentId: string; amountCents: number; currency: string }[] = [];
  for (const rawLine of csv.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const cells = line.split(",").map((c) => c.trim());
    if (cells[0] === "payment_id") continue; // header
    if (cells.length < 2) continue;
    const amount = Number(cells[1]);
    if (!cells[0] || !Number.isFinite(amount)) continue;
    out.push({ paymentId: cells[0], amountCents: Math.trunc(amount), currency: (cells[2] ?? "").toUpperCase() });
  }
  return out;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("download") === "sample") {
    const db = serviceClient();
    const { data } = await db
      .from("meypay_payments")
      .select("id, captured_cents, currency")
      .in("state", SETTLED_STATES)
      .order("created_at");
    const lines = ["payment_id,amount_cents,currency"];
    for (const p of data ?? []) lines.push(`${p.id},${p.captured_cents},${p.currency}`);
    return new NextResponse(lines.join("\n") + "\n", {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="meypay-settlement-sample.csv"',
      },
    });
  }
  return NextResponse.json({ error: "Use ?download=sample or POST a CSV." }, { status: 400 });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const csv = String(body.csv ?? "");
  const filename = String(body.filename ?? "settlement.csv");
  if (!csv.trim()) return NextResponse.json({ error: "csv is required." }, { status: 400 });

  const db = serviceClient();
  const { data: run, error: runErr } = await db
    .from("meypay_recon_runs")
    .insert({ filename, status: "running" })
    .select("*")
    .single();
  if (runErr || !run) return NextResponse.json({ error: runErr?.message ?? "run insert failed" }, { status: 500 });

  try {
    const lines = parseCsv(csv);
    const { data: payments } = await db
      .from("meypay_payments")
      .select("id, captured_cents, refunded_cents, state, currency")
      .limit(1000);
    const byId = new Map((payments ?? []).map((p) => [p.id, p] as const));

    const exceptions: {
      run_id: string;
      kind: string;
      payment_id: string | null;
      provider_ref: string;
      expected_cents: number | null;
      file_cents: number | null;
      detail: string;
    }[] = [];
    const seen = new Set<string>();
    let matched = 0;

    for (const line of lines) {
      if (seen.has(line.paymentId)) {
        exceptions.push({
          run_id: run.id,
          kind: "duplicate",
          payment_id: byId.has(line.paymentId) ? line.paymentId : null,
          provider_ref: line.paymentId,
          expected_cents: byId.get(line.paymentId)?.captured_cents ?? null,
          file_cents: line.amountCents,
          detail: "Same payment_id appears twice in the settlement file.",
        });
        continue;
      }
      seen.add(line.paymentId);
      const payment = byId.get(line.paymentId);
      if (!payment || !SETTLED_STATES.includes(payment.state)) {
        exceptions.push({
          run_id: run.id,
          kind: "missing_in_ledger",
          payment_id: null,
          provider_ref: line.paymentId,
          expected_cents: null,
          file_cents: line.amountCents,
          detail: payment
            ? `Payment exists but is ${payment.state} — nothing settled to match.`
            : "No such payment in the ledger.",
        });
        continue;
      }
      if (line.amountCents !== payment.captured_cents) {
        exceptions.push({
          run_id: run.id,
          kind: "amount_mismatch",
          payment_id: payment.id,
          provider_ref: line.paymentId,
          expected_cents: payment.captured_cents,
          file_cents: line.amountCents,
          detail: `File ${line.amountCents} ≠ ledger captured ${payment.captured_cents} (Δ ${line.amountCents - payment.captured_cents}).`,
        });
        continue;
      }
      matched++;
    }

    for (const payment of payments ?? []) {
      if (SETTLED_STATES.includes(payment.state) && !seen.has(payment.id)) {
        exceptions.push({
          run_id: run.id,
          kind: "missing_in_file",
          payment_id: payment.id,
          provider_ref: payment.id,
          expected_cents: payment.captured_cents,
          file_cents: null,
          detail: "Settled in the ledger but absent from the settlement file.",
        });
      }
    }

    if (exceptions.length) {
      const { error } = await db.from("meypay_recon_exceptions").insert(exceptions);
      if (error) throw new Error(error.message);
    }
    const { data: updated } = await db
      .from("meypay_recon_runs")
      .update({ status: "complete", line_count: lines.length, matched, exceptions: exceptions.length })
      .eq("id", run.id)
      .select("*")
      .single();
    return NextResponse.json({ run: updated ?? run, exceptions });
  } catch (err) {
    await db.from("meypay_recon_runs").update({ status: "failed" }).eq("id", run.id);
    return NextResponse.json({ error: err instanceof Error ? err.message : "recon failed" }, { status: 500 });
  }
}
