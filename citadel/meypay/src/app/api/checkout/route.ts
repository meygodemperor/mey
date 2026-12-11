import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { serviceClient } from "@/lib/server/db";
import { deliver, loadSimConfig, makeEvent, simulatorCaptureSucceeds } from "@/lib/server/simulator";
import { testCardByKey } from "@/lib/types";

/**
 * POST /api/checkout — create a payment intent and run the simulator's
 * authorization script against the chosen test card.
 *
 * Idempotency: (merchant_id, idempotency_key) is unique. A retry with
 * the same key returns the existing payment untouched — no second
 * charge, no new attempt — flagged `idempotent_replay: true` so the UI
 * can prove it.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const merchantId = String(body.merchant_id ?? "");
  const idempotencyKey = String(body.idempotency_key ?? "").trim() || `idem_${randomUUID()}`;
  const amountCents = Math.trunc(Number(body.amount_cents ?? 0));
  const cardKey = String(body.card_key ?? "approve");
  const card = testCardByKey(cardKey);

  if (!merchantId || !Number.isFinite(amountCents) || amountCents <= 0) {
    return NextResponse.json({ error: "merchant_id and a positive amount_cents are required." }, { status: 400 });
  }

  const db = serviceClient();
  const { data: merchant } = await db.from("meypay_merchants").select("*").eq("id", merchantId).maybeSingle();
  if (!merchant) return NextResponse.json({ error: "Unknown merchant." }, { status: 404 });

  const { data: existing } = await db
    .from("meypay_payments")
    .select("*")
    .eq("merchant_id", merchantId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ payment: existing, idempotent_replay: true });
  }

  const currency = String(body.currency ?? merchant.currency).toUpperCase();
  const { data: payment, error } = await db
    .from("meypay_payments")
    .insert({
      merchant_id: merchantId,
      idempotency_key: idempotencyKey,
      amount_cents: amountCents,
      currency,
      state: "processing",
      description: String(body.description ?? ""),
      card_brand: card.brand,
      card_last4: card.last4,
      test_card: card.key,
      metadata: { source: "checkout_simulator" },
    })
    .select("*")
    .single();
  if (error || !payment) {
    // Unique-violation race: another request with the same key won.
    const { data: raced } = await db
      .from("meypay_payments")
      .select("*")
      .eq("merchant_id", merchantId)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (raced) return NextResponse.json({ payment: raced, idempotent_replay: true });
    return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 500 });
  }

  const config = await loadSimConfig(db);
  if (card.key === "decline") {
    await deliver(db, config, makeEvent("payment.failed", payment, { failure_code: "card_declined", failure_message: "Your card was declined. (simulator …0002)" }));
  } else if (card.key === "auth_challenge") {
    await deliver(db, config, makeEvent("payment.requires_action", payment));
  } else {
    await deliver(db, config, makeEvent("payment.authorized", payment));
    if (card.key === "timeout") {
      // The timeout card authorizes, then its first capture times out.
      const { data: fresh } = await db.from("meypay_payments").select("*").eq("id", payment.id).maybeSingle();
      if (fresh && simulatorCaptureSucceeds(fresh) === false) {
        await deliver(db, config, makeEvent("payment.capture_failed", fresh));
      }
    }
  }

  const { data: final } = await db.from("meypay_payments").select("*").eq("id", payment.id).maybeSingle();
  return NextResponse.json({ payment: final ?? payment, idempotent_replay: false });
}
