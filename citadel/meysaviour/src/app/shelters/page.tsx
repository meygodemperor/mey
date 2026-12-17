import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { getSeat } from "@/lib/seat";
import {
  loadShelterMovements,
  loadShelters,
  loadStockItems,
  loadStockMovements,
} from "@/lib/server-data";
import { formatDateShort, formatNumber, formatQty } from "@/lib/format";
import { ShelterMovementForm, StockMovementForm } from "@/components/shelter";
import RealtimeRefresh from "@/components/RealtimeRefresh";

export const metadata: Metadata = {
  title: "Shelters and supplies",
  description: "Shelter capacity boards and depot stock, derived from append-only movement records.",
  alternates: { canonical: "/shelters" },
};

export default async function SheltersPage() {
  const client = await createServerSupabaseClient();
  const [shelters, stockItems, shelterMovements, stockMovements, seat] = await Promise.all([
    loadShelters(client),
    loadStockItems(client),
    loadShelterMovements(client),
    loadStockMovements(client),
    getSeat(),
  ]);
  const shelterName = new Map(shelters.map((s) => [s.id, s.name]));
  const itemName = new Map(stockItems.map((i) => [i.id, i.name]));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <RealtimeRefresh tables={["meysaviour_shelter_movements", "meysaviour_stock_movements"]} />
      <MeyPageHeader
        kicker="Public boards"
        title="Shelters & supplies"
        description={
          <p>
            Beds and stock are derived, never hand-counted: every intake, transfer, issue and
            delivery is an append-only movement, and the boards below sum those records live.
          </p>
        }
      />

      <section aria-label="Shelters" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Shelter capacity</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {shelters.map((s) => {
            const pct = s.capacity_beds > 0 ? Math.min(100, Math.round((s.occupied_beds / s.capacity_beds) * 100)) : 0;
            return (
              <MeyCard key={s.id}>
                <h3 className="mb-1 mt-0 text-base font-bold">{s.name}</h3>
                <p className="m-0 text-sm opacity-80">{s.area_name}</p>
                <p className="mb-0 mt-2 text-2xl font-bold">
                  {formatNumber(s.occupied_beds)}
                  <span className="text-base font-normal opacity-70"> / {formatNumber(s.capacity_beds)} beds · {pct}%</span>
                </p>
                <div
                  className="mt-2 h-2 w-full border"
                  style={{ borderColor: "var(--mey-line-strong)", borderRadius: "0.25rem", background: "var(--mey-surface-muted)" }}
                  role="img"
                  aria-label={`${s.occupied_beds} of ${s.capacity_beds} beds occupied`}
                >
                  <div className="h-full" style={{ width: `${pct}%`, background: "var(--mey-accent)", borderRadius: "0.25rem" }} />
                </div>
                <p className="mb-0 mt-2 text-sm opacity-80">{s.facilities}</p>
                {s.contact_label ? <p className="mb-0 mt-1 text-sm opacity-70">Contact: {s.contact_label}</p> : null}
              </MeyCard>
            );
          })}
        </div>
        <MeyCard>
          <h3 className="mb-2 mt-0 text-base font-bold">Recent bed movements</h3>
          <ul className="m-0 list-none p-0 text-sm">
            {shelterMovements.slice(0, 6).map((m) => (
              <li key={m.id} className="flex flex-wrap gap-x-2 border-t py-1 first:border-t-0" style={{ borderColor: "var(--mey-line)" }}>
                <span className="font-mono text-xs">{formatDateShort(m.moved_at)}</span>
                <span>{shelterName.get(m.shelter_id) ?? "Shelter"}</span>
                <strong>{m.delta_beds > 0 ? `+${m.delta_beds}` : m.delta_beds} beds</strong>
                <span className="opacity-80">{m.reason}</span>
              </li>
            ))}
          </ul>
        </MeyCard>
      </section>

      <section aria-label="Supplies" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">Depot stock</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stockItems.map((i) => {
            const low = i.on_hand <= i.reorder_level;
            return (
              <MeyCard key={i.id}>
                <h3 className="mb-1 mt-0 text-base font-bold">{i.name}</h3>
                <p className="m-0 text-2xl font-bold">
                  {formatQty(i.on_hand)}
                  <span className="text-base font-normal opacity-70"> {i.unit}</span>
                </p>
                <p className="mb-0 mt-1 text-sm" style={low ? { color: "var(--mey-danger)" } : undefined}>
                  {low ? `At or below reorder level (${formatQty(i.reorder_level)}) — resupply needed` : `Reorder below ${formatQty(i.reorder_level)} ${i.unit}`}
                </p>
              </MeyCard>
            );
          })}
        </div>
        <MeyCard>
          <h3 className="mb-2 mt-0 text-base font-bold">Recent stock movements</h3>
          <ul className="m-0 list-none p-0 text-sm">
            {stockMovements.slice(0, 6).map((m) => (
              <li key={m.id} className="flex flex-wrap gap-x-2 border-t py-1 first:border-t-0" style={{ borderColor: "var(--mey-line)" }}>
                <span className="font-mono text-xs">{formatDateShort(m.moved_at)}</span>
                <span>{itemName.get(m.item_id) ?? "Item"}</span>
                <strong>{m.delta_qty > 0 ? `+${formatQty(m.delta_qty)}` : formatQty(m.delta_qty)}</strong>
                <span className="opacity-80">
                  {m.shelter_id ? `→ ${shelterName.get(m.shelter_id) ?? "shelter"}` : "→ depot"} · {m.reason}
                </span>
              </li>
            ))}
          </ul>
        </MeyCard>
      </section>

      {seat ? (
        <>
          <section aria-label="Record bed movement" className="grid gap-4">
            <h2 className="m-0 text-xl font-bold">Record a bed movement</h2>
            <MeyCard><ShelterMovementForm shelters={shelters} /></MeyCard>
          </section>
          <section aria-label="Record stock movement" className="grid gap-4">
            <h2 className="m-0 text-xl font-bold">Record a stock movement</h2>
            <MeyCard><StockMovementForm items={stockItems} shelters={shelters} /></MeyCard>
          </section>
        </>
      ) : (
        <p className="m-0 text-sm opacity-75">
          Bed and stock movements are recorded by response teams from their seats; the boards above
          are the public sum of those records.
        </p>
      )}
    </main>
  );
}
