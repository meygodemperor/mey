import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { ServiceClient } from "./db";
import { fetchFxSnapshot } from "./fx";
import type { PaymentState } from "@/lib/types";

/**
 * The MeyPay webhook engine.
 *
 * handleSigned() is the front door every simulator delivery passes
 * through — whether it arrives as a real HTTP POST to
 * /api/webhooks/simulator or the simulator invokes it in-process:
 *   1. verify the HMAC signature (demo secret from the env),
 *   2. dedupe by provider event id (a second processed delivery of the
 *      same id is recorded as `duplicate` and changes nothing),
 *   3. apply the event only along a legal state edge — anything else is
 *      recorded as `ignored_out_of_order` and can be replayed later,
 *   4. write the balanced ledger pairs for the money movement.
 * A delivery whose predecessors were all ignored (an out-of-order
 * settle replayed after its capture lands) is allowed to process.
 */

export type ProviderEventType =
  | "payment.authorized"
  | "payment.requires_action"
  | "payment.failed"
  | "payment.captured"
  | "payment.capture_failed"
  | "payment.settled"
  | "payment.payout_paid"
  | "payment.refunded"
  | "payment.dispute_opened"
  | "payment.dispute_won"
  | "payment.dispute_lost";

export interface ProviderEvent {
  id: string;
  type: ProviderEventType | string;
  payment_id: string;
  amount_cents?: number;
  currency?: string;
  failure_code?: string;
  failure_message?: string;
  refund_cents?: number;
  reason?: string;
  dispute_id?: string;
  payout_id?: string;
  attempt_kind?: string;
  [key: string]: unknown;
}

export interface HandleResult {
  outcome: "processed" | "duplicate" | "rejected_signature" | "ignored_out_of_order" | "replayed";
  eventId?: string;
  paymentId?: string;
  state?: PaymentState;
}

const FALLBACK_SECRET = "whsec_demo_meypay_unset_in_env";

export function webhookSecret(): string {
  return process.env.MEYPAY_WEBHOOK_SECRET || FALLBACK_SECRET;
}

export function signPayload(raw: string): string {
  const hex = createHmac("sha256", webhookSecret()).update(raw, "utf8").digest("hex");
  return `sha256=${hex}`;
}

export function verifyPayload(raw: string, header: string | null): boolean {
  if (!header) return false;
  const expected = signPayload(raw);
  const a = Buffer.from(expected);
  const b = Buffer.from(header.trim());
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Platform fee in minor units, rounded half-up like the seed SQL. */
export function feeFor(amountCents: number, feeBps: number): number {
  return Math.round((amountCents * feeBps) / 10000);
}

/** Exponential capture backoff: 55s · 2^attempts, capped at an hour. */
export function backoffSeconds(attempts: number): number {
  return Math.min(55 * 2 ** attempts, 3600);
}

const EDGES: Record<string, { from: PaymentState[]; to: PaymentState }> = {
  "payment.authorized": { from: ["requires_payment", "processing", "requires_action"], to: "authorized" },
  "payment.requires_action": { from: ["requires_payment", "processing"], to: "requires_action" },
  "payment.failed": { from: ["requires_payment", "processing", "requires_action"], to: "failed" },
  "payment.captured": { from: ["authorized", "capture_failed"], to: "captured" },
  "payment.capture_failed": { from: ["authorized", "capture_failed"], to: "capture_failed" },
  "payment.settled": { from: ["captured", "partially_refunded"], to: "settled" },
  "payment.payout_paid": { from: ["settled", "partially_refunded"], to: "paid_out" },
  "payment.refunded": { from: ["captured", "settled", "partially_refunded"], to: "partially_refunded" },
  "payment.dispute_opened": { from: ["captured", "settled", "partially_refunded"], to: "disputed" },
  "payment.dispute_won": { from: ["disputed"], to: "settled" },
  "payment.dispute_lost": { from: ["disputed"], to: "refunded" },
};

interface LedgerRow {
  payment_id: string;
  merchant_id: string;
  payout_id?: string | null;
  kind: string;
  account: string;
  debit_cents: number;
  credit_cents: number;
  currency: string;
  memo: string;
}

async function writeLedger(db: ServiceClient, rows: LedgerRow[]): Promise<void> {
  if (!rows.length) return;
  const { error } = await db.from("meypay_ledger_entries").insert(rows);
  if (error) throw new Error(`ledger insert failed: ${error.message}`);
}

async function writeAttempt(
  db: ServiceClient,
  paymentId: string,
  kind: string,
  status: string,
  detail: string,
  providerRef = "",
): Promise<void> {
  const { error } = await db.from("meypay_attempts").insert({ payment_id: paymentId, kind, status, provider_ref: providerRef, detail });
  if (error) throw new Error(`attempt insert failed: ${error.message}`);
}

async function recordEvent(
  db: ServiceClient,
  event: ProviderEvent,
  status: HandleResult["outcome"],
  signatureValid: boolean,
  paymentId?: string | null,
): Promise<void> {
  await db.from("meypay_webhook_events").insert({
    provider_event_id: event.id,
    type: event.type,
    payment_id: paymentId ?? event.payment_id ?? null,
    signature_valid: signatureValid,
    status,
    deliveries: 1,
    payload: event,
    processed_at: status === "processed" || status === "replayed" ? new Date().toISOString() : null,
  });
}

/**
 * Process one verified provider event. `replay` marks a deliberate
 * re-delivery from the webhook log (recorded as `replayed` when it lands).
 */
export async function processEvent(
  db: ServiceClient,
  event: ProviderEvent,
  opts: { replay?: boolean } = {},
): Promise<HandleResult> {
  // 2 · Dedupe: an already-processed id changes nothing, ever.
  const { data: prior } = await db
    .from("meypay_webhook_events")
    .select("status")
    .eq("provider_event_id", event.id);
  const alreadyProcessed = (prior ?? []).some((r) => r.status === "processed" || r.status === "replayed");
  if (alreadyProcessed) {
    await recordEvent(db, event, "duplicate", true);
    return { outcome: "duplicate", eventId: event.id, paymentId: event.payment_id };
  }

  const { data: payment } = await db.from("meypay_payments").select("*").eq("id", event.payment_id).maybeSingle();
  if (!payment) {
    await recordEvent(db, event, "ignored_out_of_order", true, null);
    return { outcome: "ignored_out_of_order", eventId: event.id, paymentId: event.payment_id };
  }
  const { data: merchant } = await db.from("meypay_merchants").select("*").eq("id", payment.merchant_id).maybeSingle();
  const feeBps = merchant?.fee_bps ?? 290;
  const currency: string = payment.currency;
  const amt: number = payment.amount_cents;
  const now = new Date().toISOString();

  const edge = EDGES[event.type];
  const current = payment.state as PaymentState;
  if (!edge || !edge.from.includes(current)) {
    await recordEvent(db, event, "ignored_out_of_order", true, payment.id);
    return { outcome: "ignored_out_of_order", eventId: event.id, paymentId: payment.id, state: current };
  }

  const patch: Record<string, unknown> = { state: edge.to, updated_at: now };
  const meta: Record<string, unknown> = { ...((payment.metadata as Record<string, unknown>) ?? {}) };
  const ledger: LedgerRow[] = [];
  const row = (kind: string, account: string, debit: number, credit: number, memo: string, payoutId?: string | null): LedgerRow => ({
    payment_id: payment.id,
    merchant_id: payment.merchant_id,
    payout_id: payoutId ?? null,
    kind,
    account,
    debit_cents: debit,
    credit_cents: credit,
    currency,
    memo,
  });

  switch (event.type) {
    case "payment.authorized": {
      ledger.push(
        row("authorization", "processor_clearing", amt, 0, "Authorisation hold placed"),
        row("authorization", "authorizations_hold", 0, amt, "Authorisation hold placed"),
      );
      await writeAttempt(
        db,
        payment.id,
        event.attempt_kind === "auth_confirm" ? "auth_confirm" : "authorize",
        "approved",
        event.attempt_kind === "auth_confirm"
          ? "3-D Secure authentication confirmed — authorisation approved."
          : "Simulator approved the authorisation.",
        `sim_auth_${event.id.slice(0, 8)}`,
      );
      break;
    }
    case "payment.requires_action": {
      await writeAttempt(db, payment.id, "authorize", "requires_action", "Simulator requires 3-D Secure authentication (…3220).", `sim_auth_${event.id.slice(0, 8)}`);
      break;
    }
    case "payment.failed": {
      patch.failure_code = event.failure_code ?? "card_declined";
      patch.failure_message = event.failure_message ?? "Your card was declined. (simulator …0002)";
      await writeAttempt(db, payment.id, "authorize", "declined", "Simulator declined the authorisation (…0002).", `sim_auth_${event.id.slice(0, 8)}`);
      break;
    }
    case "payment.captured": {
      const fee = feeFor(amt, feeBps);
      const seller = amt - fee;
      patch.captured_cents = amt;
      patch.captured_at = now;
      patch.capture_attempts = (payment.capture_attempts ?? 0) + 1;
      patch.next_retry_at = null;
      ledger.push(
        row("capture", "authorizations_hold", amt, 0, "Capture — hold released"),
        row("capture", "seller_payable", 0, seller, `Capture — seller share`),
        row("capture", "platform_fees", 0, fee, `Capture — platform fee retained (${feeBps} bps)`),
      );
      await writeAttempt(db, payment.id, "capture", "succeeded", "Simulator captured the authorised funds.", `sim_cap_${event.id.slice(0, 8)}`);
      const fx = await fetchFxSnapshot(currency, amt);
      if (fx) {
        patch.fx_base = fx.base;
        patch.fx_quote = fx.quote;
        patch.fx_rate = fx.rate;
        patch.fx_amount = fx.amount;
        patch.fx_as_of = fx.asOf;
      }
      break;
    }
    case "payment.capture_failed": {
      const attempts = (payment.capture_attempts ?? 0) + 1;
      patch.capture_attempts = attempts;
      patch.next_retry_at = new Date(Date.now() + backoffSeconds(attempts) * 1000).toISOString();
      await writeAttempt(
        db,
        payment.id,
        "capture",
        "timeout",
        `Capture attempt ${attempts} timed out at the provider — worker retry queued with exponential backoff.`,
        `sim_cap_${event.id.slice(0, 8)}`,
      );
      break;
    }
    case "payment.settled": {
      patch.settled_at = now;
      ledger.push(
        row("settlement", "settlement_clearing", amt, 0, "Provider settlement received"),
        row("settlement", "processor_clearing", 0, amt, "Provider settlement received"),
      );
      break;
    }
    case "payment.payout_paid": {
      const captured: number = payment.captured_cents;
      const refunded: number = payment.refunded_cents;
      const sellerShare = captured - feeFor(captured, feeBps) - (refunded - feeFor(refunded, feeBps));
      ledger.push(
        row("payout", "seller_payable", sellerShare, 0, "Payout — seller share paid", event.payout_id ?? null),
        row("payout", "payout_clearing", 0, sellerShare, "Payout — seller share paid", event.payout_id ?? null),
      );
      patch.paid_out_at = now;
      await writeAttempt(db, payment.id, "payout", "succeeded", "Seller share paid out; platform fee retained.", `sim_pay_${event.id.slice(0, 8)}`);
      break;
    }
    case "payment.refunded": {
      const refund = Math.min(Number(event.refund_cents ?? 0), payment.captured_cents - payment.refunded_cents);
      if (refund <= 0) {
        await recordEvent(db, event, "ignored_out_of_order", true, payment.id);
        return { outcome: "ignored_out_of_order", eventId: event.id, paymentId: payment.id, state: current };
      }
      const feePart = feeFor(refund, feeBps);
      const sellerPart = refund - feePart;
      const newRefunded = payment.refunded_cents + refund;
      patch.refunded_cents = newRefunded;
      patch.state = newRefunded >= payment.captured_cents ? "refunded" : "partially_refunded";
      ledger.push(
        row("refund", "seller_payable", sellerPart, 0, "Refund — seller share reversed"),
        row("refund", "platform_fees", feePart, 0, "Refund — fee share reversed"),
        row("refund", "refunds_payable", 0, refund, "Refund owed to cardholder"),
      );
      await writeAttempt(db, payment.id, "refund", "succeeded", `Refund of ${refund} issued by the merchant.`, `sim_ref_${event.id.slice(0, 8)}`);
      break;
    }
    case "payment.dispute_opened": {
      const remain = payment.captured_cents - payment.refunded_cents;
      const feeRemain = feeFor(payment.captured_cents, feeBps) - feeFor(payment.refunded_cents, feeBps);
      const sellerRemain = remain - feeRemain;
      const { data: dispute, error } = await db
        .from("meypay_disputes")
        .insert({
          payment_id: payment.id,
          reason: String(event.reason ?? "Cardholder dispute"),
          amount_cents: remain,
          state: "open",
          evidence_due: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        })
        .select("id")
        .single();
      if (error) throw new Error(`dispute insert failed: ${error.message}`);
      meta.pre_dispute_state = current;
      meta.dispute_id = dispute.id;
      patch.metadata = meta;
      ledger.push(
        row("dispute_hold", "seller_payable", sellerRemain, 0, "Dispute opened — seller share frozen"),
        row("dispute_hold", "platform_fees", feeRemain, 0, "Dispute opened — fee share frozen"),
        row("dispute_hold", "dispute_holds", 0, remain, "Dispute opened — funds frozen until resolved"),
      );
      await writeAttempt(db, payment.id, "dispute", "opened", "Dispute opened — captured funds frozen in dispute_holds.", `sim_dis_${event.id.slice(0, 8)}`);
      break;
    }
    case "payment.dispute_won":
    case "payment.dispute_lost": {
      const { data: open } = await db
        .from("meypay_disputes")
        .select("*")
        .eq("payment_id", payment.id)
        .eq("state", "open")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const remain = payment.captured_cents - payment.refunded_cents;
      const feeRemain = feeFor(payment.captured_cents, feeBps) - feeFor(payment.refunded_cents, feeBps);
      const sellerRemain = remain - feeRemain;
      if (open) {
        await db
          .from("meypay_disputes")
          .update({ state: event.type === "payment.dispute_won" ? "won" : "lost", resolved_at: now })
          .eq("id", open.id);
      }
      if (event.type === "payment.dispute_won") {
        const back = (meta.pre_dispute_state as PaymentState) ?? "settled";
        patch.state = back;
        ledger.push(
          row("dispute_release", "dispute_holds", remain, 0, "Dispute won — funds released"),
          row("dispute_release", "seller_payable", 0, sellerRemain, "Dispute won — seller share released"),
          row("dispute_release", "platform_fees", 0, feeRemain, "Dispute won — fee share released"),
        );
        await writeAttempt(db, payment.id, "dispute", "won", "Evidence accepted — frozen funds released back to payable.", `sim_dis_${event.id.slice(0, 8)}`);
      } else {
        ledger.push(
          row("dispute_loss", "dispute_holds", remain, 0, "Dispute lost — funds returned via issuer"),
          row("dispute_loss", "dispute_losses", 0, remain, "Dispute lost — funds returned via issuer"),
        );
        await writeAttempt(db, payment.id, "dispute", "lost", "Dispute lost — frozen funds left dispute_holds.", `sim_dis_${event.id.slice(0, 8)}`);
      }
      break;
    }
    default:
      await recordEvent(db, event, "ignored_out_of_order", true, payment.id);
      return { outcome: "ignored_out_of_order", eventId: event.id, paymentId: payment.id, state: current };
  }

  if (ledger.length) await writeLedger(db, ledger);
  const { error: updErr } = await db.from("meypay_payments").update(patch).eq("id", payment.id);
  if (updErr) throw new Error(`payment update failed: ${updErr.message}`);
  await recordEvent(db, event, opts.replay ? "replayed" : "processed", true, payment.id);
  return {
    outcome: opts.replay ? "replayed" : "processed",
    eventId: event.id,
    paymentId: payment.id,
    state: patch.state as PaymentState,
  };
}

/**
 * The webhook front door: verify first, then process. A bad signature is
 * recorded (rejected_signature) and acked with 401 — the payment never moves.
 */
export async function handleSignedWebhook(
  db: ServiceClient,
  rawBody: string,
  signatureHeader: string | null,
  opts: { replay?: boolean } = {},
): Promise<{ httpStatus: number; result: HandleResult }> {
  let parsed: ProviderEvent | null = null;
  try {
    parsed = JSON.parse(rawBody) as ProviderEvent;
  } catch {
    parsed = null;
  }
  if (!verifyPayload(rawBody, signatureHeader) || !parsed?.id || !parsed?.type) {
    if (parsed?.id) {
      await db.from("meypay_webhook_events").insert({
        provider_event_id: parsed.id,
        type: parsed.type ?? "unknown",
        payment_id: (parsed.payment_id as string) ?? null,
        signature_valid: false,
        status: "rejected_signature",
        deliveries: 1,
        payload: parsed,
      });
    }
    return { httpStatus: 401, result: { outcome: "rejected_signature", eventId: parsed?.id } };
  }
  const result = await processEvent(db, parsed, opts);
  return { httpStatus: 200, result };
}
