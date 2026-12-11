import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/db";
import { handleSignedWebhook } from "@/lib/server/engine";

/**
 * POST /api/webhooks/simulator — the provider's delivery endpoint.
 * Header: x-meypay-signature: sha256=<hmac hex> over the raw body.
 * Ack fast: verify → dedupe → apply legal edge → 200. Duplicate
 * deliveries are acked too (with outcome: "duplicate") so the provider
 * stops retrying; the ledger log shows the dedupe hit.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-meypay-signature");
  const db = serviceClient();
  const { httpStatus, result } = await handleSignedWebhook(db, raw, signature);
  return NextResponse.json({ received: httpStatus === 200, outcome: result.outcome }, { status: httpStatus });
}
