import Link from "next/link";
import { MeyCard, MeyPageHeader, MeyTable, MeyTag } from "@meymatrix/ui";
import { getMerchants, getPayments, getPayouts } from "@/lib/data";
import { formatMoney, formatWhen, shortId } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PayoutsPage() {
  const [payouts, merchants, payments] = await Promise.all([getPayouts(), getMerchants(), getPayments()]);
  const merchantName = new Map(merchants.map((m) => [m.id, m.name]));
  const awaiting = payments.filter((p) => p.state === "settled" || (p.state === "partially_refunded" && p.settled_at));

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Merchant money-out"
        title="Payouts"
        description={
          <p>
            Each payout splits automatically: the platform fee stays in platform_fees, the seller share leaves
            seller_payable through payout_clearing. Pay out from the payment page once it settles.
          </p>
        }
        eye="coin"
      />

      <MeyCard className="p-5">
        <h2 className="font-heading text-2xl font-semibold uppercase">Payout journal</h2>
        <div className="mt-4">
          <MeyTable
            caption="All payouts"
            columns={[
              { key: "merchant", label: "Merchant" },
              { key: "gross", label: "Gross captured" },
              { key: "fee", label: "Platform fee" },
              { key: "seller", label: "Seller paid" },
              { key: "state", label: "State" },
              { key: "when", label: "Paid" },
            ]}
            rows={payouts.map((p) => ({
              merchant: merchantName.get(p.merchant_id) ?? "—",
              gross: formatMoney(p.gross_cents, p.currency),
              fee: formatMoney(p.fee_cents, p.currency),
              seller: formatMoney(p.amount_cents, p.currency),
              state: <MeyTag variant={p.state === "paid" ? "secondary" : "default"}>{p.state}</MeyTag>,
              when: p.paid_at ? formatWhen(p.paid_at) : formatWhen(p.created_at),
            }))}
          />
          {!payouts.length ? (
            <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>No payouts yet.</p>
          ) : null}
        </div>
      </MeyCard>

      <MeyCard className="p-5">
        <h2 className="font-heading text-2xl font-semibold uppercase">Settled, awaiting payout</h2>
        <div className="mt-4">
          <MeyTable
            caption="Settled payments awaiting payout"
            columns={[
              { key: "id", label: "Payment" },
              { key: "merchant", label: "Merchant" },
              { key: "amount", label: "Amount" },
              { key: "open", label: "" },
            ]}
            rows={awaiting.map((p) => ({
              id: shortId(p.id) + "…",
              merchant: merchantName.get(p.merchant_id) ?? "—",
              amount: formatMoney(p.amount_cents, p.currency),
              open: (
                <Link href={`/payments/${p.id}`} className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
                  Pay out →
                </Link>
              ),
            }))}
          />
          {!awaiting.length ? (
            <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing settled is waiting — settle a captured payment to queue one.</p>
          ) : null}
        </div>
      </MeyCard>
    </div>
  );
}
