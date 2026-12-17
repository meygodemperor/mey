import type { Metadata } from "next";
import { MeyCard, MeyPageHeader, MeyTable } from "@meymatrix/ui";
import { getMaterials, getStockBoard } from "@/lib/server-data";
import { myProfile } from "@/lib/session";
import { FactoryTabs } from "@/components/seat/FactoryTabs";
import ReceiveLotForm from "@/components/factory/ReceiveLotForm";
import { formatCents, formatQty } from "@/lib/board-types";
import { formatDateShort } from "@/lib/format";

export const metadata: Metadata = {
  title: "Materials",
  description: "MeyFoundry materials inventory — lots, stock derived from the ledger, and the move history.",
  alternates: { canonical: "/materials" },
  robots: { index: false, follow: true },
};

const KIND_LABEL: Record<string, string> = {
  in: "Received",
  reserve: "Reserved",
  consume: "Consumed",
  release: "Released",
  return: "Returned",
};

export default async function MaterialsPage() {
  const [board, materials, profile] = await Promise.all([
    getStockBoard(),
    getMaterials(),
    myProfile(),
  ]);
  const isMaster = profile?.role === "forgemaster";
  const totalValue = board.stock.reduce((n, s) => n + (s.stock_value_cents ?? 0), 0);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-16 sm:pt-40">
      <FactoryTabs />
      <MeyPageHeader
        eye="water"
        kicker="water · stock ledger"
        title="Materials & Ledger"
        description={
          <p>
            On-hand, reserved and available are never typed in — they sum from the append-only
            ledger. Receipts land lot by lot; reservations hold stock for orders; consumption
            books when a build hits the bench.
          </p>
        }
      />

      <div className="overflow-x-auto">
        <MeyTable
          caption={`Stock by material — total value ${formatCents(totalValue)} (derived)`}
          columns={[
            { key: "sku", label: "SKU" },
            { key: "name", label: "Material" },
            { key: "on_hand", label: "On hand", align: "end" },
            { key: "reserved", label: "Reserved", align: "end" },
            { key: "available", label: "Available", align: "end" },
            { key: "value", label: "Stock value", align: "end" },
          ]}
          rows={board.stock.map((s) => ({
            sku: <span className="font-mono text-xs font-bold">{s.sku}</span>,
            name: (
              <span>
                {s.name}{" "}
                <span style={{ color: "var(--mey-text-muted)" }}>({s.unit})</span>
                {Number(s.available) <= Number(s.reorder_threshold) ? (
                  <span className="ml-2 font-mono text-[0.65rem] font-bold uppercase tracking-wider" style={{ color: "var(--mey-warning)" }}>
                    reorder
                  </span>
                ) : null}
              </span>
            ),
            on_hand: formatQty(Number(s.on_hand)),
            reserved: formatQty(Number(s.reserved)),
            available: formatQty(Number(s.available)),
            value: formatCents(s.stock_value_cents),
          }))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard className="p-5">
          <h2 className="font-heading text-xl font-semibold">Lots ({board.lots.length})</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {board.lots.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono font-bold">{l.lot_code}</span>
                <span>{l.material_name}</span>
                <span style={{ color: "var(--mey-text-muted)" }}>
                  {formatQty(Number(l.qty_received))} received · {l.supplier} · {formatDateShort(l.received_at)}
                </span>
              </li>
            ))}
            {board.lots.length === 0 ? <li style={{ color: "var(--mey-text-muted)" }}>No lots received yet.</li> : null}
          </ul>
        </MeyCard>

        <MeyCard className="p-5">
          <h2 className="font-heading text-xl font-semibold">Receive stock</h2>
          {isMaster ? (
            <ReceiveLotForm materials={materials} />
          ) : (
            <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
              Only the forgemaster receives lots — every receipt writes its ledger row in the same
              transaction, so the stock table above is always the ledger, summed.
            </p>
          )}
        </MeyCard>
      </div>

      <section>
        <h2 className="font-heading text-2xl font-semibold">Recent ledger moves</h2>
        <div className="mt-4 overflow-x-auto">
          <MeyTable
            caption="Append-only ledger — newest first"
            columns={[
              { key: "when", label: "When" },
              { key: "kind", label: "Move" },
              { key: "material", label: "Material" },
              { key: "qty", label: "Qty", align: "end" },
              { key: "order", label: "Order" },
              { key: "actor", label: "Signed" },
            ]}
            rows={board.ledger.map((r) => ({
              when: formatDateShort(r.created_at),
              kind: <span className="font-mono text-xs font-bold uppercase">{KIND_LABEL[r.kind] ?? r.kind}</span>,
              material: `${r.material_name} (${r.sku})`,
              qty: `${formatQty(Number(r.qty))} ${r.unit}`,
              order: r.order_code ? <span className="font-mono text-xs">{r.order_code}</span> : "—",
              actor: r.actor_name ?? "—",
            }))}
          />
        </div>
      </section>
    </main>
  );
}
