import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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
  const reorderNeeded = board.stock.filter(
    (s) => Number(s.available) <= Number(s.reorder_threshold),
  );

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

      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-semibold">
          Reorder needed ({reorderNeeded.length})
        </h2>
        {reorderNeeded.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Every material sits above its reorder level (available vs threshold, derived from
            the ledger).
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {reorderNeeded.map((s) => (
              <li key={s.material_id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono font-bold">{s.sku}</span>
                <span>{s.name}</span>
                <span style={{ color: "var(--mey-warning)" }}>
                  {formatQty(Number(s.available))} available ≤ {formatQty(Number(s.reorder_threshold))} {s.unit} reorder level
                </span>
                <Link
                  href={`/materials?material=${s.material_id}#receive-stock`}
                  className="font-mono text-xs font-bold uppercase tracking-[0.12em] underline underline-offset-4"
                  style={{ color: "var(--mey-accent)" }}
                >
                  Receive lot ↓
                </Link>
              </li>
            ))}
          </ul>
        )}
      </MeyCard>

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

        <MeyCard className="scroll-mt-40 p-5" >
          <h2 id="receive-stock" className="scroll-mt-40 font-heading text-xl font-semibold">Receive stock</h2>
          {isMaster ? (
            <Suspense fallback={null}>
              <ReceiveLotForm materials={materials} />
            </Suspense>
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
