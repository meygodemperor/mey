/**
 * MeyPay data layer — server-side reads against the shared Supabase
 * project (meypay_ tables, see supabase/migrations/20261211000002).
 * Reads use the browser-pipe server client under RLS public-SELECT;
 * every mutation lives in a route handler with the service client.
 * Reads fail soft to empty lists so a missing env var shows an empty
 * console instead of a crashed page.
 */
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type {
  Attempt,
  Dispute,
  LedgerEntry,
  Merchant,
  Payment,
  PaymentState,
  Payout,
  ReconException,
  ReconRun,
  SimConfig,
  WebhookEvent,
} from "./types";

type Db = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function read<T>(
  build: (db: Db) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  try {
    const db = await createServerSupabaseClient();
    const { data, error } = await build(db);
    if (error) throw error;
    return data ?? [];
  } catch (err) {
    console.error("[meypay] read failed", err);
    return [];
  }
}

async function readOne<T>(
  build: (db: Db) => PromiseLike<{ data: T | null; error: unknown }>,
): Promise<T | null> {
  try {
    const db = await createServerSupabaseClient();
    const { data, error } = await build(db);
    if (error) throw error;
    return data ?? null;
  } catch (err) {
    console.error("[meypay] readOne failed", err);
    return null;
  }
}

export const getMerchants = () =>
  read<Merchant>((db) => db.from("meypay_merchants").select("*").order("name"));

export function getPayments(state?: string) {
  let q = fetchPaymentsQuery(state);
  return q;
}

function fetchPaymentsQuery(state?: string) {
  return read<Payment>((db) => {
    let query = db.from("meypay_payments").select("*").order("created_at", { ascending: false }).limit(200);
    if (state && state !== "all") query = query.eq("state", state as PaymentState);
    return query;
  });
}

export const getPayment = (id: string) =>
  readOne<Payment>((db) => db.from("meypay_payments").select("*").eq("id", id).maybeSingle());

export const getAttempts = (paymentId: string) =>
  read<Attempt>((db) =>
    db.from("meypay_attempts").select("*").eq("payment_id", paymentId).order("created_at"),
  );

export const getLedgerForPayment = (paymentId: string) =>
  read<LedgerEntry>((db) =>
    db.from("meypay_ledger_entries").select("*").eq("payment_id", paymentId).order("created_at"),
  );

export const getRecentLedger = (limit = 30) =>
  read<LedgerEntry>((db) =>
    db.from("meypay_ledger_entries").select("*").order("created_at", { ascending: false }).limit(limit),
  );

export const getPayouts = () =>
  read<Payout>((db) => db.from("meypay_payouts").select("*").order("created_at", { ascending: false }));

export const getPayoutPayments = (payoutId: string) =>
  read<{ payment_id: string; gross_cents: number; fee_cents: number; seller_cents: number }>((db) =>
    db.from("meypay_payout_payments").select("*").eq("payout_id", payoutId),
  );

export const getDisputes = () =>
  read<Dispute>((db) => db.from("meypay_disputes").select("*").order("created_at", { ascending: false }));

export const getWebhookEvents = (limit = 120) =>
  read<WebhookEvent>((db) =>
    db.from("meypay_webhook_events").select("*").order("received_at", { ascending: false }).limit(limit),
  );

export const getWebhooksForPayment = (paymentId: string) =>
  read<WebhookEvent>((db) =>
    db
      .from("meypay_webhook_events")
      .select("*")
      .eq("payment_id", paymentId)
      .order("received_at", { ascending: false }),
  );

export const getReconRuns = () =>
  read<ReconRun>((db) =>
    db.from("meypay_recon_runs").select("*").order("created_at", { ascending: false }).limit(10),
  );

export const getReconExceptions = (runId?: string) =>
  read<ReconException>((db) => {
    let q = db.from("meypay_recon_exceptions").select("*").order("created_at", { ascending: false }).limit(200);
    if (runId) q = q.eq("run_id", runId);
    return q;
  });

export const getSimConfig = () =>
  readOne<SimConfig>((db) => db.from("meypay_sim_config").select("*").eq("id", 1).maybeSingle());

export const getWebhookEvent = (id: string) =>
  readOne<WebhookEvent>((db) => db.from("meypay_webhook_events").select("*").eq("id", id).maybeSingle());
