/**
 * MeyPay shared types + the simulator's test-card script. Client-safe:
 * imported by pages and client components alike. The signing secret and
 * the service client never live here.
 */

export type PaymentState =
  | "requires_payment"
  | "processing"
  | "requires_action"
  | "authorized"
  | "capture_failed"
  | "captured"
  | "settled"
  | "paid_out"
  | "failed"
  | "partially_refunded"
  | "refunded"
  | "disputed";

export const PAYMENT_STATES: PaymentState[] = [
  "requires_payment",
  "processing",
  "requires_action",
  "authorized",
  "capture_failed",
  "captured",
  "settled",
  "paid_out",
  "failed",
  "partially_refunded",
  "refunded",
  "disputed",
];

export const STATE_LABEL: Record<PaymentState, string> = {
  requires_payment: "Requires payment",
  processing: "Processing",
  requires_action: "Requires action",
  authorized: "Authorized",
  capture_failed: "Capture failed",
  captured: "Captured",
  settled: "Settled",
  paid_out: "Paid out",
  failed: "Failed",
  partially_refunded: "Partially refunded",
  refunded: "Refunded",
  disputed: "Disputed",
};

/** Where each state sits on the happy-path timeline (for the detail rail). */
export const STATE_FLOW: PaymentState[] = [
  "requires_payment",
  "authorized",
  "captured",
  "settled",
  "paid_out",
];

export interface Merchant {
  id: string;
  slug: string;
  name: string;
  descriptor: string;
  fee_bps: number;
  currency: string;
  created_at: string;
}

export interface Payment {
  id: string;
  merchant_id: string;
  idempotency_key: string;
  amount_cents: number;
  captured_cents: number;
  refunded_cents: number;
  currency: string;
  state: PaymentState;
  description: string;
  card_brand: string;
  card_last4: string;
  test_card: string;
  failure_code: string | null;
  failure_message: string | null;
  capture_attempts: number;
  next_retry_at: string | null;
  fx_base: string | null;
  fx_quote: string | null;
  fx_rate: number | string | null;
  fx_amount: number | string | null;
  fx_as_of: string | null;
  captured_at: string | null;
  settled_at: string | null;
  paid_out_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Attempt {
  id: string;
  payment_id: string;
  kind: "authorize" | "capture" | "refund" | "payout" | "dispute" | "auth_confirm";
  status: string;
  provider_ref: string;
  detail: string;
  created_at: string;
}

export interface LedgerEntry {
  id: string;
  payment_id: string | null;
  merchant_id: string | null;
  payout_id: string | null;
  kind: string;
  account: string;
  debit_cents: number;
  credit_cents: number;
  currency: string;
  memo: string;
  created_at: string;
}

export interface Payout {
  id: string;
  merchant_id: string;
  gross_cents: number;
  fee_cents: number;
  amount_cents: number;
  currency: string;
  state: "pending" | "paid";
  created_at: string;
  paid_at: string | null;
}

export interface Dispute {
  id: string;
  payment_id: string;
  reason: string;
  amount_cents: number;
  state: "open" | "won" | "lost";
  evidence_due: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface WebhookEvent {
  id: string;
  provider_event_id: string;
  type: string;
  payment_id: string | null;
  signature_valid: boolean;
  status: "processed" | "duplicate" | "rejected_signature" | "ignored_out_of_order" | "replayed";
  deliveries: number;
  payload: Record<string, unknown>;
  received_at: string;
  processed_at: string | null;
}

export interface ReconRun {
  id: string;
  filename: string;
  line_count: number;
  matched: number;
  exceptions: number;
  status: "running" | "complete" | "failed";
  created_at: string;
}

export interface ReconException {
  id: string;
  run_id: string;
  kind: "missing_in_ledger" | "amount_mismatch" | "duplicate" | "missing_in_file";
  payment_id: string | null;
  provider_ref: string;
  expected_cents: number | null;
  file_cents: number | null;
  detail: string;
  created_at: string;
}

export interface SimConfig {
  id: number;
  duplicate_webhooks: boolean;
  out_of_order: boolean;
  updated_at: string;
}

/** The simulator's scripted test cards (Stripe-test-mode style). */
export interface TestCard {
  key: string;
  number: string;
  brand: string;
  last4: string;
  outcome: string;
  blurb: string;
}

export const TEST_CARDS: TestCard[] = [
  {
    key: "approve",
    number: "4242 4242 4242 4242",
    brand: "Visa",
    last4: "4242",
    outcome: "Approved",
    blurb: "Authorizes cleanly. Capture, settle and payout from the payment page.",
  },
  {
    key: "decline",
    number: "4000 0000 0000 0002",
    brand: "Visa",
    last4: "0002",
    outcome: "Declined",
    blurb: "Issuer declines the authorization — the payment fails, no ledger entries.",
  },
  {
    key: "auth_challenge",
    number: "4000 0025 0000 3220",
    brand: "Visa",
    last4: "3220",
    outcome: "Authentication required",
    blurb: "3-D Secure challenge. Confirm authentication on the payment page to proceed.",
  },
  {
    key: "timeout",
    number: "4000 0000 0000 0195",
    brand: "Visa",
    last4: "0195",
    outcome: "Capture timeouts",
    blurb: "Authorizes, then capture times out twice. The worker retries with backoff and the third attempt lands.",
  },
];

export function testCardByKey(key: string): TestCard {
  return TEST_CARDS.find((c) => c.key === key) ?? TEST_CARDS[0];
}
