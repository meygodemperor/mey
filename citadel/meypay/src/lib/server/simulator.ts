import "server-only";
import { randomUUID } from "node:crypto";
import type { ServiceClient } from "./db";
import { handleSignedWebhook, signPayload, type ProviderEvent, type ProviderEventType } from "./engine";
import type { Payment, SimConfig } from "@/lib/types";

/**
 * The simulated provider. It answers charges, then delivers signed
 * webhooks back through the same front door a real provider POST would
 * hit (/api/webhooks/simulator). Two misbehaviours are switchable from
 * the settings page, because production providers have both:
 *  - duplicate_webhooks: every event is delivered twice (the second is
 *    deduped by event id in the engine),
 *  - out_of_order: used by the capture action to deliver `settled`
 *    before `captured` (ignored), then replay it once capture lands.
 */

export async function loadSimConfig(db: ServiceClient): Promise<SimConfig> {
  const { data } = await db.from("meypay_sim_config").select("*").eq("id", 1).maybeSingle();
  return (
    data ?? {
      id: 1,
      duplicate_webhooks: true,
      out_of_order: false,
      updated_at: new Date().toISOString(),
    }
  );
}

export function makeEvent(
  type: ProviderEventType,
  payment: Pick<Payment, "id" | "amount_cents" | "currency">,
  extra: Record<string, unknown> = {},
): ProviderEvent {
  return {
    id: `evt_${randomUUID().replace(/-/g, "").slice(0, 24)}`,
    type,
    payment_id: payment.id,
    amount_cents: payment.amount_cents,
    currency: payment.currency,
    ...extra,
  };
}

/** Deliver one event through the signed front door (twice when duplicates are on). */
export async function deliver(db: ServiceClient, config: SimConfig, event: ProviderEvent): Promise<void> {
  const raw = JSON.stringify(event);
  const sig = signPayload(raw);
  await handleSignedWebhook(db, raw, sig);
  if (config.duplicate_webhooks) {
    await handleSignedWebhook(db, raw, sig);
  }
}

/** Deliver exactly once regardless of the duplicate switch (out-of-order choreography). */
export async function deliverOnce(db: ServiceClient, event: ProviderEvent): Promise<void> {
  const raw = JSON.stringify(event);
  await handleSignedWebhook(db, raw, signPayload(raw));
}

/**
 * The timeout card's script: capture times out until the third overall
 * capture attempt. `capture_attempts` counts tries already made.
 */
export function simulatorCaptureSucceeds(payment: Pick<Payment, "test_card" | "capture_attempts">): boolean {
  if (payment.test_card === "timeout") return payment.capture_attempts >= 2;
  return true;
}
