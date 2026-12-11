"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel } from "@meymatrix/ui";
import { formatMoney, parseMoneyToCents } from "@/lib/format";
import type { Payment } from "@/lib/types";

/**
 * PaymentActions — lifecycle verbs for one payment. Each posts to the
 * actions route, which asks the simulator for a signed webhook; the
 * engine moves the state and writes the ledger. Buttons render only
 * for legal edges from the current state.
 */
export default function PaymentActions({ payment }: { payment: Payment }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [disputeReason, setDisputeReason] = useState("Product not received");
  const state = payment.state;
  const refundable = payment.captured_cents - payment.refunded_cents;

  async function act(action: string, extra: Record<string, unknown> = {}) {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch(`/api/payments/${payment.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed.");
      setMessage(
        action === "capture" && data.capture_result === "timeout"
          ? "Capture timed out at the provider — the worker will retry with backoff (or run it now from Settings)."
          : `Simulator webhook delivered — payment is now ${data.payment?.state?.replaceAll("_", " ") ?? "updated"}.`,
      );
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  const canRefund = ["captured", "settled", "partially_refunded"].includes(state) && refundable > 0;
  const canDispute = ["captured", "settled", "partially_refunded"].includes(state);

  return (
    <MeyCard className="p-5">
      <h2 className="font-mono text-[0.72rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        Move this payment
      </h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {state === "requires_action" ? (
          <MeyButton disabled={busy !== null} onClick={() => act("confirm_auth")}>
            {busy === "confirm_auth" ? "Confirming…" : "Confirm 3-D Secure authentication"}
          </MeyButton>
        ) : null}
        {state === "authorized" || state === "capture_failed" ? (
          <MeyButton disabled={busy !== null} onClick={() => act("capture")}>
            {busy === "capture" ? "Capturing…" : state === "capture_failed" ? "Retry capture now" : "Capture authorized funds"}
          </MeyButton>
        ) : null}
        {state === "captured" || state === "partially_refunded" ? (
          <MeyButton disabled={busy !== null} onClick={() => act("settle")}>
            {busy === "settle" ? "Settling…" : "Settle from provider"}
          </MeyButton>
        ) : null}
        {state === "settled" || state === "partially_refunded" ? (
          <MeyButton disabled={busy !== null} onClick={() => act("payout")}>
            {busy === "payout" ? "Paying out…" : "Pay out seller share"}
          </MeyButton>
        ) : null}
        {state === "disputed" ? (
          <>
            <MeyButton disabled={busy !== null} onClick={() => act("resolve_dispute", { outcome: "won" })}>
              Resolve dispute — won
            </MeyButton>
            <MeyButton variant="outline" disabled={busy !== null} onClick={() => act("resolve_dispute", { outcome: "lost" })}>
              Resolve dispute — lost
            </MeyButton>
          </>
        ) : null}
        {state === "failed" || state === "paid_out" || state === "refunded" || state === "requires_payment" ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
            {state === "requires_payment"
              ? "This intent has no card attempt yet — authorize it from the checkout simulator."
              : "Terminal state — no further moves. The timeline and ledger below are the record."}
          </p>
        ) : null}
      </div>

      {canRefund ? (
        <div className="mt-5 grid gap-2 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
          <MeyLabel htmlFor="mp-refund">Refund (up to {formatMoney(refundable, payment.currency)})</MeyLabel>
          <div className="flex gap-2">
            <MeyInput
              id="mp-refund"
              inputMode="decimal"
              placeholder="Partial amount, e.g. 25.00"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              className="font-mono"
            />
            <MeyButton
              variant="secondary"
              disabled={busy !== null || parseMoneyToCents(refundAmount) === null}
              onClick={() => act("refund", { amount_cents: parseMoneyToCents(refundAmount) })}
            >
              Refund
            </MeyButton>
          </div>
          <p className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            The fee share reverses pro-rata with the seller share.
          </p>
        </div>
      ) : null}

      {canDispute ? (
        <div className="mt-5 grid gap-2 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
          <MeyLabel htmlFor="mp-dispute">Open a dispute (freezes {formatMoney(refundable, payment.currency)})</MeyLabel>
          <div className="flex gap-2">
            <MeyInput id="mp-dispute" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
            <MeyButton variant="outline" disabled={busy !== null} onClick={() => act("dispute", { reason: disputeReason })}>
              Open dispute
            </MeyButton>
          </div>
        </div>
      ) : null}

      {message ? (
        <p className="mt-4 border p-3 font-mono text-sm" style={{ borderColor: "var(--mey-line-strong)" }} role="status">
          {message}
        </p>
      ) : null}
    </MeyCard>
  );
}
