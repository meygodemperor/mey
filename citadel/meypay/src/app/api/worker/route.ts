import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/db";
import { deliver, loadSimConfig, makeEvent, simulatorCaptureSucceeds } from "@/lib/server/simulator";

/**
 * The retry worker. Vercel Cron hits GET /api/worker daily (vercel.json);
 * the console's "Run worker now" button POSTs { force: true } to retry
 * every capture_failed payment immediately instead of waiting for its
 * exponential-backoff slot (55s · 2^attempts, computed by the engine).
 * GET is protected by MEYPAY_CRON_SECRET when set (Vercel Cron sends it
 * as a bearer token automatically); POST is the console's manual path.
 */

async function runWorker(force: boolean) {
  const db = serviceClient();
  const config = await loadSimConfig(db);
  let query = db.from("meypay_payments").select("*").eq("state", "capture_failed").order("next_retry_at");
  if (!force) query = query.lte("next_retry_at", new Date().toISOString());
  const { data: due, error } = await query;
  if (error) throw new Error(error.message);

  const results: { payment_id: string; outcome: string; attempts: number }[] = [];
  for (const payment of due ?? []) {
    if (simulatorCaptureSucceeds(payment)) {
      await deliver(db, config, makeEvent("payment.captured", payment));
      results.push({ payment_id: payment.id, outcome: "captured", attempts: payment.capture_attempts + 1 });
    } else {
      await deliver(db, config, makeEvent("payment.capture_failed", payment));
      results.push({ payment_id: payment.id, outcome: "timeout_retry_scheduled", attempts: payment.capture_attempts + 1 });
    }
  }
  return { processed: results.length, force, results };
}

export async function GET(request: Request) {
  const cronSecret = process.env.MEYPAY_CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized cron invocation." }, { status: 401 });
    }
  }
  const summary = await runWorker(false);
  return NextResponse.json({ ok: true, ...summary });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const summary = await runWorker(body.force === true);
  return NextResponse.json({ ok: true, ...summary });
}
