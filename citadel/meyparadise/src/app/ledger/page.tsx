import { MeyCard, MeyTable, MeyTag } from "@meymatrix/ui";
import { formatNumber, formatRand } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { LedgerForm } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

/** Ledger seat — running costs. Energy rows are derived from the
 * manual meter entries (kWh × tariff); the rest are costs the
 * household entered by hand. The total is the sum of every row —
 * recomputed from the raw entries on each read, never stored. */
export default async function LedgerPage() {
  const data = await loadCitadel();
  const meterSum = data.meterEntries.reduce((s, m) => s + m.costCents, 0);
  const manualSum = data.ledgerEntries.reduce((s, l) => s + l.amountCents, 0);

  return (
    <SeatPage
      data={data}
      eye="lightning"
      kicker="Ledger"
      title="Running costs, derived in the open"
      description="Energy cost is not typed in anywhere: it derives from each day's meter read (kWh × tariff). Manual costs are entered by hand. The total below is the sum of the rows — meter-derived plus manual."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Meter-derived energy
          </p>
          <p className="mt-2 text-2xl font-bold">{formatRand(meterSum)}</p>
          <p className="mt-1 text-sm opacity-80">
            {formatNumber(data.meterEntries.length)} meter days × {formatNumber(data.home.tariffCentsPerKwh)}c/kWh
          </p>
        </MeyCard>
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Manually entered costs
          </p>
          <p className="mt-2 text-2xl font-bold">{formatRand(manualSum)}</p>
          <p className="mt-1 text-sm opacity-80">{formatNumber(data.ledgerEntries.length)} entries</p>
        </MeyCard>
        <MeyCard>
          <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Ledger total
          </p>
          <p className="mt-2 text-2xl font-bold">{formatRand(data.ledgerTotalCents)}</p>
          <p className="mt-1 text-sm opacity-80">
            {formatRand(meterSum)} + {formatRand(manualSum)}
          </p>
        </MeyCard>
      </div>

      <MeyCard>
        <MeyTable
          caption="Running ledger — derived energy rows and manual costs"
          columns={[
            { key: "day", label: "Day" },
            { key: "label", label: "Item" },
            { key: "origin", label: "Origin" },
            { key: "amount", label: "Amount", align: "end" },
          ]}
          rows={data.ledgerRows.map((r) => ({
            day: r.day,
            label: (
              <span>
                <strong>{r.label}</strong>
                <span className="block text-xs opacity-70">{r.detail}</span>
              </span>
            ),
            origin: (
              <MeyTag variant={r.origin === "meter-derived" ? "secondary" : "outline"}>
                {r.origin === "meter-derived" ? "meter-derived" : "manual"}
              </MeyTag>
            ),
            amount: formatRand(r.amountCents),
          }))}
        />
        {data.ledgerRows.length === 0 ? (
          <p className="mt-2 text-sm opacity-70">No meter reads or costs yet — the ledger starts with the first entry.</p>
        ) : null}
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Enter a running cost</h2>
        <LedgerForm />
      </MeyCard>
    </SeatPage>
  );
}
