import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/db";
import { feeFor } from "@/lib/server/engine";
import { deliver, deliverOnce, loadSimConfig, makeEvent, simulatorCaptureSucceeds } from "@/lib/server/simulator";

/**
 * POST /api/payments/[id]/actions — lifecycle verbs. Each verb asks the
 * simulator for the corresponding signed webhook; the engine applies it
 * only along a legal edge and writes the ledger. The browser never
 * writes payment state directly.
 *   confirm_auth · capture · settle · payout · refund · dispute · resolve_dispute
 */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  const action = String(body.action ?? "");
  const db = serviceClient();
  const { data: payment } = await db.from("meypay_payments").select("*").eq("id", id).maybeSingle();
  if (!payment) return NextResponse.json({ error: "Unknown payment." }, { status: 404 });
  const { data: merchant } = await db.from("meypay_merchants").select("*").eq("id", payment.merchant_id).maybeSingle();
  const feeBps = merchant?.fee_bps ?? 290;
  const config = await loadSimConfig(db);
  const state = payment.state as string;

  const fresh = async () => {
    const { data } = await db.from("meypay_payments").select("*").eq("id", id).maybeSingle();
    return data ?? payment;
  };
  const done = async (extra: Record<string, unknown> = {}) =>
    NextResponse.json({ payment: await fresh(), ...extra });

  switch (action) {
    case "confirm_auth": {
      if (state !== "requires_action") return NextResponse.json({ error: `Cannot confirm authentication from ${state}.` }, { status: 409 });
      await deliver(db, config, makeEvent("payment.authorized", payment, { attempt_kind: "auth_confirm" }));
      return done();
    }
    case "capture": {
      if (state !== "authorized" && state !== "capture_failed")
        return NextResponse.json({ error: `Cannot capture from ${state}.` }, { status: 409 });
      if (!simulatorCaptureSucceeds(payment)) {
        await deliver(db, config, makeEvent("payment.capture_failed", payment));
        return done({ capture_result: "timeout" });
      }
      if (config.out_of_order) {
        // Choreography: settled arrives before captured (ignored), then
        // the same settled event is replayed once capture has landed.
        const settledEvent = makeEvent("payment.settled", payment);
        await deliverOnce(db, settledEvent);
        await deliver(db, config, makeEvent("payment.captured", payment));
        const raw = JSON.stringify(settledEvent);
        const { handleSignedWebhook, signPayload } = await import("@/lib/server/engine");
        await handleSignedWebhook(db, raw, signPayload(raw), { replay: true });
        return done({ capture_result: "captured_after_out_of_order_settle" });
      }
      await deliver(db, config, makeEvent("payment.captured", payment));
      return done({ capture_result: "captured" });
    }
    case "settle": {
      if (state !== "captured" && state !== "partially_refunded")
        return NextResponse.json({ error: `Cannot settle from ${state}.` }, { status: 409 });
      await deliver(db, config, makeEvent("payment.settled", payment));
      return done();
    }
    case "payout": {
      if (state !== "settled" && state !== "partially_refunded")
        return NextResponse.json({ error: `Cannot pay out from ${state}.` }, { status: 409 });
      const captured: number = payment.captured_cents;
      const refunded: number = payment.refunded_cents;
      const gross = captured - refunded;
      const feeRetained = feeFor(captured, feeBps) - feeFor(refunded, feeBps);
      const sellerShare = gross - feeRetained;
      if (sellerShare <= 0) return NextResponse.json({ error: "Nothing left to pay out." }, { status: 409 });
      const { data: payout, error } = await db
        .from("meypay_payouts")
        .insert({
          merchant_id: payment.merchant_id,
          gross_cents: gross,
          fee_cents: feeRetained,
          amount_cents: sellerShare,
          currency: payment.currency,
          state: "paid",
          paid_at: new Date().toISOString(),
        })
        .select("*")
        .single();
      if (error || !payout) return NextResponse.json({ error: error?.message ?? "payout failed" }, { status: 500 });
      await db.from("meypay_payout_payments").insert({
        payout_id: payout.id,
        payment_id: payment.id,
        gross_cents: gross,
        fee_cents: feeRetained,
        seller_cents: sellerShare,
      });
      await deliver(db, config, makeEvent("payment.payout_paid", payment, { payout_id: payout.id }));
      return done({ payout });
    }
    case "refund": {
      const refundCents = Math.trunc(Number(body.amount_cents ?? 0));
      if (!["captured", "settled", "partially_refunded"].includes(state))
        return NextResponse.json({ error: `Cannot refund from ${state}.` }, { status: 409 });
      if (refundCents <= 0 || payment.refunded_cents + refundCents > payment.captured_cents)
        return NextResponse.json({ error: "Refund must be positive and within the captured amount." }, { status: 400 });
      await deliver(db, config, makeEvent("payment.refunded", payment, { refund_cents: refundCents }));
      return done();
    }
    case "dispute": {
      if (!["captured", "settled", "partially_refunded"].includes(state))
        return NextResponse.json({ error: `Cannot dispute from ${state}.` }, { status: 409 });
      await deliver(db, config, makeEvent("payment.dispute_opened", payment, { reason: String(body.reason ?? "Cardholder dispute") }));
      return done();
    }
    case "resolve_dispute": {
      const outcome = String(body.outcome ?? "");
      if (state !== "disputed")
        return NextResponse.json({ error: `No open dispute on a ${state} payment.` }, { status: 409 });
      if (outcome !== "won" && outcome !== "lost")
        return NextResponse.json({ error: "outcome must be won or lost." }, { status: 400 });
      await deliver(db, config, makeEvent(outcome === "won" ? "payment.dispute_won" : "payment.dispute_lost", payment));
      return done();
    }
    default:
      return NextResponse.json({ error: `Unknown action ${action}.` }, { status: 400 });
  }
}
