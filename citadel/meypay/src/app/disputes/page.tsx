import { MeyCard, MeyEmpty, MeyPageHeader, MeyTable, MeyTag } from "@meymatrix/ui";
import { getDisputes, getPayments } from "@/lib/data";
import { formatMoney, formatWhen, shortId } from "@/lib/format";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DisputesPage() {
  const [disputes, payments] = await Promise.all([getDisputes(), getPayments()]);
  const byId = new Map(payments.map((p) => [p.id, p]));
  const open = disputes.filter((d) => d.state === "open");

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Frozen funds"
        title="Disputes"
        description={
          <p>
            Opening a dispute moves the captured seller + fee shares into dispute_holds — the money is frozen,
            neither payable nor spendable, until the dispute resolves. Won releases it back; lost sends it out
            through dispute_losses.
          </p>
        }
        eye="coin"
      />

      {open.length ? (
        <MeyCard className="p-5">
          <h2 className="font-heading text-2xl font-semibold uppercase">Open — evidence due</h2>
          <div className="mt-4">
            <MeyTable
              caption="Open disputes"
              columns={[
                { key: "payment", label: "Payment" },
                { key: "reason", label: "Reason" },
                { key: "frozen", label: "Frozen" },
                { key: "due", label: "Evidence due" },
                { key: "state", label: "State" },
              ]}
              rows={open.map((d) => {
                const p = byId.get(d.payment_id);
                return {
                  payment: (
                    <Link href={`/payments/${d.payment_id}`} style={{ color: "var(--mey-accent)" }}>
                      {shortId(d.payment_id)}…
                    </Link>
                  ),
                  reason: d.reason,
                  frozen: formatMoney(d.amount_cents, p?.currency ?? "USD"),
                  due: d.evidence_due ?? "—",
                  state: <MeyTag variant="outline">{d.state}</MeyTag>,
                };
              })}
            />
          </div>
          <p className="mt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Resolve from the payment page — won releases the hold, lost writes it off.
          </p>
        </MeyCard>
      ) : (
        <MeyEmpty
          title="No open disputes"
          description={<p>Open one from any captured or settled payment — its funds freeze in dispute_holds until you resolve it.</p>}
        />
      )}

      <MeyCard className="p-5">
        <h2 className="font-heading text-2xl font-semibold uppercase">Dispute history</h2>
        <div className="mt-4">
          <MeyTable
            caption="All disputes"
            columns={[
              { key: "payment", label: "Payment" },
              { key: "amount", label: "Amount" },
              { key: "state", label: "Outcome" },
              { key: "opened", label: "Opened" },
              { key: "resolved", label: "Resolved" },
            ]}
            rows={disputes.map((d) => ({
              payment: shortId(d.payment_id) + "…",
              amount: formatMoney(d.amount_cents, byId.get(d.payment_id)?.currency ?? "USD"),
              state: <MeyTag variant={d.state === "won" ? "secondary" : d.state === "lost" ? "outline" : "default"}>{d.state}</MeyTag>,
              opened: formatWhen(d.created_at),
              resolved: d.resolved_at ? formatWhen(d.resolved_at) : "—",
            }))}
          />
          {!disputes.length ? (
            <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>No disputes on record.</p>
          ) : null}
        </div>
      </MeyCard>
    </div>
  );
}
