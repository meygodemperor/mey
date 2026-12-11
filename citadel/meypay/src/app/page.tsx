import Link from "next/link";
import { MeyButton, MeyCard, MeyGlyph, MeyPageHeader, MeyTable } from "@meymatrix/ui";
import { getMerchants, getPayments, getRecentLedger, getWebhookEvents } from "@/lib/data";
import { formatMoney, isToday, shortId } from "@/lib/format";
import { PAYMENT_STATES, STATE_LABEL, type PaymentState } from "@/lib/types";
import { SITE } from "@/lib/site";
import StateTag from "@/components/StateTag";
import LiveRefresh from "@/components/LiveRefresh";

export const dynamic = "force-dynamic";

const eyebrowCls = "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";

export default async function ConsoleHome() {
  const [payments, merchants, ledger, webhooks] = await Promise.all([
    getPayments(),
    getMerchants(),
    getRecentLedger(18),
    getWebhookEvents(200),
  ]);
  const merchantName = new Map(merchants.map((m) => [m.id, m.name]));

  const todayCaptured = payments.filter((p) => p.captured_at && isToday(p.captured_at));
  const volumeByCurrency = new Map<string, number>();
  for (const p of todayCaptured) {
    volumeByCurrency.set(p.currency, (volumeByCurrency.get(p.currency) ?? 0) + p.captured_cents);
  }
  const beyondAuth = payments.filter(
    (p) => !["requires_payment", "processing", "requires_action", "failed"].includes(p.state),
  ).length;
  const declines = payments.filter((p) => p.state === "failed").length;
  const authRate = beyondAuth + declines > 0 ? Math.round((beyondAuth / (beyondAuth + declines)) * 100) : 0;
  const dedupes = webhooks.filter((w) => w.status === "duplicate").length;
  const openDisputes = payments.filter((p) => p.state === "disputed").length;
  const retryDue = payments.filter(
    (p) => p.state === "capture_failed" && (!p.next_retry_at || new Date(p.next_retry_at).getTime() <= Date.now()),
  ).length;
  const stateCounts = PAYMENT_STATES.map((s) => ({
    state: s,
    n: payments.filter((p) => p.state === s).length,
  }));

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pb-20 sm:px-6">
      <section className="mt-6 grid justify-items-center gap-5 pt-10 text-center sm:pt-12">
        <div className="coin-aura relative grid place-items-center p-6" style={{ color: "var(--mey-accent)" }}>
          <MeyGlyph element="coin" size={84} label="MeyPay coin glyph" />
        </div>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          {SITE.name} · Payment orchestrator
        </p>
        <h1 className="font-heading max-w-3xl text-4xl leading-[1.05] font-semibold tracking-tight uppercase sm:text-6xl">
          Every payment, <span className="mint-gradient">ruled into the ledger.</span>
        </h1>
        <p className="max-w-2xl text-lg" style={{ color: "var(--mey-text-muted)" }}>
          A simulated provider settles through HMAC-signed webhooks — deduped by event id, applied only along legal
          edges, and written as balanced double-entry pairs. Fees split, payouts pay, disputes freeze. No real money
          moves; every behaviour is real.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <MeyButton size="lg" href="/checkout">Run a checkout</MeyButton>
          <MeyButton size="lg" variant="secondary" href="/payments">Browse payments</MeyButton>
        </div>
        <LiveRefresh tables={["meypay_payments", "meypay_ledger_entries", "meypay_webhook_events"]} />
      </section>

      <section aria-label="Today at a glance" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MeyCard className="p-5">
          <p className={eyebrowCls} style={{ color: "var(--mey-text-muted)" }}>Captured today</p>
          <p className="ledger-rule mt-2 pb-2 font-mono text-3xl font-bold">
            {volumeByCurrency.size
              ? [...volumeByCurrency.entries()].map(([cur, v]) => formatMoney(v, cur)).join(" · ")
              : formatMoney(0)}
          </p>
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            {todayCaptured.length} capture{todayCaptured.length === 1 ? "" : "s"} landed today
          </p>
        </MeyCard>
        <MeyCard className="p-5">
          <p className={eyebrowCls} style={{ color: "var(--mey-text-muted)" }}>Authorization rate</p>
          <p className="ledger-rule mt-2 pb-2 font-mono text-3xl font-bold">{authRate}%</p>
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            {beyondAuth} authorized-past · {declines} declined
          </p>
        </MeyCard>
        <MeyCard className="p-5">
          <p className={eyebrowCls} style={{ color: "var(--mey-text-muted)" }}>Webhook dedupe hits</p>
          <p className="ledger-rule mt-2 pb-2 font-mono text-3xl font-bold">{dedupes}</p>
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            duplicate deliveries acked, ledger untouched
          </p>
        </MeyCard>
        <MeyCard className="p-5">
          <p className={eyebrowCls} style={{ color: "var(--mey-text-muted)" }}>Needs attention</p>
          <p className="ledger-rule mt-2 pb-2 font-mono text-3xl font-bold">
            {openDisputes + retryDue}
          </p>
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            {openDisputes} disputed · {retryDue} capture retries due
          </p>
        </MeyCard>
      </section>

      <section className="grid gap-4">
        <MeyPageHeader kicker="State counts — derived live" title="Where the money sits" eye="coin" eyeSize={44} />
        <div className="flex flex-wrap gap-2">
          {stateCounts.map(({ state, n }) => (
            <Link
              key={state}
              href={`/payments?state=${state}`}
              className="inline-flex items-center gap-2 border px-3 py-1.5"
              style={{ borderColor: "var(--mey-line)", borderRadius: 2, background: "var(--mey-surface)" }}
            >
              <StateTag state={state as PaymentState} />
              <span className="font-mono text-sm font-bold">{n}</span>
              <span className="sr-only">payments in {STATE_LABEL[state]}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <MeyCard className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-heading text-2xl font-semibold uppercase">Latest payments</h2>
            <Link href="/payments" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
              All payments →
            </Link>
          </div>
          <div className="mt-4">
            <MeyTable
              caption="Latest payments"
              columns={[
                { key: "id", label: "Payment" },
                { key: "merchant", label: "Merchant" },
                { key: "amount", label: "Amount" },
                { key: "state", label: "State" },
              ]}
              rows={payments.slice(0, 10).map((p) => ({
                id: (
                  <Link href={`/payments/${p.id}`} style={{ color: "var(--mey-accent)" }}>
                    {shortId(p.id)}…
                  </Link>
                ),
                merchant: merchantName.get(p.merchant_id) ?? "—",
                amount: formatMoney(p.amount_cents, p.currency),
                state: <StateTag state={p.state} />,
              }))}
            />
          </div>
        </MeyCard>

        <MeyCard className="p-5">
          <h2 className="font-heading text-2xl font-semibold uppercase">Latest ledger</h2>
          <div className="mt-4 grid gap-2">
            {ledger.slice(0, 12).map((e) => (
              <div key={e.id} className="flex items-baseline justify-between gap-3 border-b pb-2 font-mono text-xs" style={{ borderColor: "var(--mey-line)" }}>
                <span>
                  <span className="font-bold">{e.account}</span>{" "}
                  <span style={{ color: "var(--mey-text-muted)" }}>
                    {e.debit_cents > 0 ? "Dr" : "Cr"} {e.memo}
                  </span>
                </span>
                <span className="whitespace-nowrap font-bold">
                  {formatMoney(e.debit_cents || e.credit_cents, e.currency)}
                </span>
              </div>
            ))}
            {!ledger.length ? (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No ledger entries yet.</p>
            ) : null}
          </div>
          <p className="mt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Every event writes balanced pairs — open a payment for its full journal.
          </p>
        </MeyCard>
      </section>
    </div>
  );
}
