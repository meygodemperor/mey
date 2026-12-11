import { MeyCard, MeyPageHeader, MeyTable } from "@meymatrix/ui";
import { getPayments, getReconExceptions, getReconRuns } from "@/lib/data";
import { formatMoney, formatWhen, shortId } from "@/lib/format";
import ReconPanel from "@/components/ReconPanel";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReconciliationPage() {
  const [payments, runs, exceptions] = await Promise.all([
    getPayments(),
    getReconRuns(),
    getReconExceptions(),
  ]);
  const settled = payments.filter((p) => ["settled", "paid_out", "disputed"].includes(p.state));
  const money = (p: (typeof settled)[number] | undefined, cents: number | null, cur?: string) =>
    cents !== null ? formatMoney(cents, cur ?? p?.currency ?? "USD") : "—";

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Settlement files"
        title="Reconciliation"
        description={
          <p>
            Upload the provider&apos;s settlement CSV and the job matches every line against captured ledger
            amounts. Nothing mismatched is ever dropped silently — each exception lists the ledger amount, the
            file amount, and what diverged.
          </p>
        }
        eye="coin"
      />

      <MeyCard className="p-5 sm:p-6">
        <ReconPanel settled={settled} />
      </MeyCard>

      <MeyCard className="p-5">
        <h2 className="font-heading text-2xl font-semibold uppercase">Runs &amp; exceptions</h2>
        <div className="mt-4 grid gap-6">
          <MeyTable
            caption="Reconciliation runs"
            columns={[
              { key: "file", label: "File" },
              { key: "lines", label: "Lines" },
              { key: "matched", label: "Matched" },
              { key: "exc", label: "Exceptions" },
              { key: "status", label: "Status" },
              { key: "when", label: "When" },
            ]}
            rows={runs.map((r) => ({
              file: r.filename,
              lines: r.line_count,
              matched: r.matched,
              exc: r.exceptions,
              status: r.status,
              when: formatWhen(r.created_at),
            }))}
          />
          <MeyTable
            caption="All recorded exceptions"
            columns={[
              { key: "kind", label: "Kind" },
              { key: "payment", label: "Payment" },
              { key: "ledger", label: "Ledger" },
              { key: "file", label: "File" },
              { key: "detail", label: "Detail" },
            ]}
            rows={exceptions.map((x) => ({
              kind: x.kind.replaceAll("_", " "),
              payment: x.payment_id ? (
                <Link href={`/payments/${x.payment_id}`} style={{ color: "var(--mey-accent)" }}>
                  {shortId(x.payment_id)}…
                </Link>
              ) : (
                x.provider_ref.slice(0, 8) + "…"
              ),
              ledger: money(undefined, x.expected_cents),
              file: money(undefined, x.file_cents),
              detail: x.detail,
            }))}
          />
          {!exceptions.length ? (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No exceptions recorded yet.</p>
          ) : null}
        </div>
      </MeyCard>
    </div>
  );
}
