import Link from "next/link";
import { notFound } from "next/navigation";
import { MeyCard, MeyPageHeader, MeyStepper, MeyTable } from "@meymatrix/ui";
import {
  getAttempts,
  getLedgerForPayment,
  getMerchants,
  getPayment,
  getWebhooksForPayment,
} from "@/lib/data";
import { formatMoney, formatWhen } from "@/lib/format";
import { STATE_FLOW } from "@/lib/types";
import StateTag from "@/components/StateTag";
import PaymentActions from "@/components/PaymentActions";
import LiveRefresh from "@/components/LiveRefresh";

export const dynamic = "force-dynamic";

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [payment, merchants, attempts, ledger, webhooks] = await Promise.all([
    getPayment(id),
    getMerchants(),
    getAttempts(id),
    getLedgerForPayment(id),
    getWebhooksForPayment(id),
  ]);
  if (!payment) notFound();
  const merchant = merchants.find((m) => m.id === payment.merchant_id);
  const flowIndex = STATE_FLOW.indexOf(payment.state);
  const stepperValue = flowIndex >= 0 ? payment.state : (STATE_FLOW[STATE_FLOW.length - 1] as string);
  const fee = Math.round((payment.captured_cents * (merchant?.fee_bps ?? 290)) / 10000);
  const sellerShare = payment.captured_cents - fee - (payment.refunded_cents - Math.round((payment.refunded_cents * (merchant?.fee_bps ?? 290)) / 10000));

  const meta: [string, string][] = [
    ["Payment id", payment.id],
    ["Idempotency key", payment.idempotency_key],
    ["Merchant", merchant ? `${merchant.name} (${merchant.currency})` : payment.merchant_id],
    ["Description", payment.description || "—"],
    ["Card", payment.card_last4 ? `${payment.card_brand} ···· ${payment.card_last4}` : "—"],
    ["Test script", payment.test_card || "—"],
    ["Created", formatWhen(payment.created_at)],
  ];
  if (payment.failure_message) meta.push(["Failure", `${payment.failure_code ?? ""} — ${payment.failure_message}`]);
  if (payment.captured_at) meta.push(["Captured at", formatWhen(payment.captured_at)]);
  if (payment.settled_at) meta.push(["Settled at", formatWhen(payment.settled_at)]);
  if (payment.paid_out_at) meta.push(["Paid out at", formatWhen(payment.paid_out_at)]);
  if (payment.state === "capture_failed" && payment.next_retry_at)
    meta.push(["Next worker retry", `${formatWhen(payment.next_retry_at)} (attempt ${payment.capture_attempts})`]);
  if (payment.fx_rate !== null && payment.fx_quote)
    meta.push(["FX snapshot at capture", `1 ${payment.fx_base} = ${payment.fx_rate} ${payment.fx_quote} · ${payment.fx_amount} ${payment.fx_quote} · ${payment.fx_as_of}`]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Payment detail"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {formatMoney(payment.amount_cents, payment.currency)} <StateTag state={payment.state} />
          </span>
        }
        description={<p>{payment.description || "No description."} — timeline, ledger journal and provider attempts for this payment.</p>}
        eye="coin"
        actions={<LiveRefresh />}
      />

      <MeyCard className="p-5">
        <MeyStepper
          value={stepperValue}
          steps={STATE_FLOW.map((s) => ({ value: s, label: s.replaceAll("_", " "), icon: null }))}
          aria-label="Happy-path state timeline"
        />
        <dl className="mt-5 grid gap-x-6 gap-y-2 font-mono text-sm sm:grid-cols-2">
          {meta.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
              <dt style={{ color: "var(--mey-text-muted)" }}>{k}</dt>
              <dd className="text-right break-all">{v}</dd>
            </div>
          ))}
          {payment.captured_cents > 0 ? (
            <>
              <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
                <dt style={{ color: "var(--mey-text-muted)" }}>Platform fee retained</dt>
                <dd>{formatMoney(fee - Math.round((payment.refunded_cents * (merchant?.fee_bps ?? 290)) / 10000), payment.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
                <dt style={{ color: "var(--mey-text-muted)" }}>Seller share</dt>
                <dd>{formatMoney(sellerShare, payment.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b pb-1" style={{ borderColor: "var(--mey-line)" }}>
                <dt style={{ color: "var(--mey-text-muted)" }}>Refunded so far</dt>
                <dd>{formatMoney(payment.refunded_cents, payment.currency)}</dd>
              </div>
            </>
          ) : null}
        </dl>
      </MeyCard>

      <PaymentActions payment={payment} />

      <section className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <MeyCard className="p-5">
          <h2 className="font-heading text-2xl font-semibold uppercase">Attempts</h2>
          <ol className="mt-4 grid gap-3">
            {attempts.map((a) => (
              <li key={a.id} className="border-b pb-3" style={{ borderColor: "var(--mey-line)" }}>
                <p className="font-mono text-sm font-bold">
                  {a.kind} · {a.status}
                </p>
                <p className="mt-0.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>{a.detail}</p>
                <p className="mt-0.5 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {a.provider_ref} · {formatWhen(a.created_at)}
                </p>
              </li>
            ))}
            {!attempts.length ? (
              <li className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No provider attempts yet.</li>
            ) : null}
          </ol>
        </MeyCard>

        <MeyCard className="p-5">
          <h2 className="font-heading text-2xl font-semibold uppercase">Ledger journal</h2>
          <div className="mt-4">
            <MeyTable
              caption="Append-only double-entry ledger for this payment"
              columns={[
                { key: "account", label: "Account" },
                { key: "kind", label: "Kind" },
                { key: "debit", label: "Debit" },
                { key: "credit", label: "Credit" },
              ]}
              rows={ledger.map((e) => ({
                account: e.account,
                kind: `${e.kind}${e.memo ? ` — ${e.memo}` : ""}`,
                debit: e.debit_cents ? formatMoney(e.debit_cents, e.currency) : "—",
                credit: e.credit_cents ? formatMoney(e.credit_cents, e.currency) : "—",
              }))}
            />
            {!ledger.length ? (
              <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                No money has moved — a declined or unauthenticated payment writes no ledger entries.
              </p>
            ) : null}
          </div>
        </MeyCard>
      </section>

      <MeyCard className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-2xl font-semibold uppercase">Webhooks on this payment</h2>
          <Link href="/webhooks" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Full log →
          </Link>
        </div>
        <div className="mt-4">
          <MeyTable
            caption="Webhook deliveries for this payment"
            columns={[
              { key: "type", label: "Event" },
              { key: "status", label: "Status" },
              { key: "sig", label: "Signature" },
              { key: "when", label: "Received" },
            ]}
            rows={webhooks.map((w) => ({
              type: w.type,
              status: w.status.replaceAll("_", " "),
              sig: w.signature_valid ? "valid HMAC" : "invalid",
              when: formatWhen(w.received_at),
            }))}
          />
          {!webhooks.length ? (
            <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>The simulator has delivered nothing for this payment yet.</p>
          ) : null}
        </div>
      </MeyCard>
    </div>
  );
}
