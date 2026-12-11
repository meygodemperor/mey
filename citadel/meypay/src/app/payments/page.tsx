import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTable } from "@meymatrix/ui";
import { getMerchants, getPayments } from "@/lib/data";
import { formatMoney, formatWhen, shortId } from "@/lib/format";
import { PAYMENT_STATES, STATE_LABEL, type PaymentState } from "@/lib/types";
import StateTag from "@/components/StateTag";
import LiveRefresh from "@/components/LiveRefresh";

export const dynamic = "force-dynamic";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state } = await searchParams;
  const [payments, merchants] = await Promise.all([getPayments(state), getMerchants()]);
  const merchantName = new Map(merchants.map((m) => [m.id, m.name]));
  const filter = state && PAYMENT_STATES.includes(state as PaymentState) ? state : "all";

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="MeyPay console"
        title="Payments"
        description={<p>Every intent, in ledger order. Each row opens the full timeline — attempts, ledger pairs and the webhooks that moved it.</p>}
        eye="coin"
        actions={<LiveRefresh />}
      />
      <nav aria-label="Filter payments by state" className="flex flex-wrap gap-2">
        <Link
          href="/payments"
          className="border px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase"
          style={{
            borderColor: filter === "all" ? "var(--mey-accent)" : "var(--mey-line)",
            background: filter === "all" ? "var(--mey-accent)" : "var(--mey-surface)",
            color: filter === "all" ? "var(--mey-accent-ink)" : "var(--mey-text-muted)",
            borderRadius: 2,
          }}
        >
          All states
        </Link>
        {PAYMENT_STATES.map((s) => (
          <Link
            key={s}
            href={`/payments?state=${s}`}
            className="border px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase"
            style={{
              borderColor: filter === s ? "var(--mey-accent)" : "var(--mey-line)",
              background: filter === s ? "var(--mey-accent)" : "var(--mey-surface)",
              color: filter === s ? "var(--mey-accent-ink)" : "var(--mey-text-muted)",
              borderRadius: 2,
            }}
          >
            {STATE_LABEL[s]}
          </Link>
        ))}
      </nav>

      <MeyCard className="p-5">
        <MeyTable
          caption={filter === "all" ? "All payments" : `Payments in state ${STATE_LABEL[filter as PaymentState]}`}
          columns={[
            { key: "id", label: "Payment" },
            { key: "merchant", label: "Merchant" },
            { key: "amount", label: "Amount" },
            { key: "captured", label: "Captured" },
            { key: "state", label: "State" },
            { key: "card", label: "Card" },
            { key: "when", label: "Created" },
          ]}
          rows={payments.map((p) => ({
            id: (
              <Link href={`/payments/${p.id}`} style={{ color: "var(--mey-accent)" }}>
                {shortId(p.id)}…
              </Link>
            ),
            merchant: merchantName.get(p.merchant_id) ?? "—",
            amount: formatMoney(p.amount_cents, p.currency),
            captured: p.captured_cents ? formatMoney(p.captured_cents, p.currency) : "—",
            state: <StateTag state={p.state} />,
            card: p.card_last4 ? `${p.card_brand} ···· ${p.card_last4}` : "—",
            when: formatWhen(p.created_at),
          }))}
        />
        {!payments.length ? (
          <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            No payments in this state. Run a checkout to mint one.
          </p>
        ) : null}
      </MeyCard>
    </div>
  );
}
