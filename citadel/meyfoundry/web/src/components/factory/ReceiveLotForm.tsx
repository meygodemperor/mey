"use client";

/**
 * ReceiveLotForm — forgemaster stock receipt. POSTs to /api/materials
 * (receive_lot RPC): the lot and its ledger 'in' row land atomically,
 * and the material's catalogue cost follows the receipt price.
 */
import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import type { MaterialRow } from "@/lib/board-types";

export default function ReceiveLotForm({ materials }: { materials: MaterialRow[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? "");

  // Reorder list preselect: ?material=<id> from the reorder-needed rows.
  useEffect(() => {
    const wanted = searchParams.get("material");
    if (wanted && materials.some((m) => m.id === wanted)) setMaterialId(wanted);
  }, [searchParams, materials]);
  const [lotCode, setLotCode] = useState("");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [supplier, setSupplier] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const res = await fetch("/api/materials", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "receive",
          client_op_id: crypto.randomUUID(),
          material_id: materialId,
          lot_code: lotCode.trim(),
          qty: Number(qty),
          unit_cost_cents: Math.round(Number(cost || 0) * 100),
          supplier: supplier.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not receive the lot.");
      setDone(`Lot ${lotCode.trim()} received — stock value updated from the ledger.`);
      setLotCode("");
      setQty("");
      setCost("");
      setSupplier("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not receive the lot.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-4 flex flex-col gap-3" onSubmit={onSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <MeyLabel htmlFor="lot-material">Material</MeyLabel>
          <MeySelect id="lot-material" value={materialId} onChange={(e) => setMaterialId(e.target.value)}>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>{m.name} ({m.sku})</option>
            ))}
          </MeySelect>
        </div>
        <div>
          <MeyLabel htmlFor="lot-code">Lot code</MeyLabel>
          <MeyInput id="lot-code" value={lotCode} onChange={(e) => setLotCode(e.target.value)} placeholder="e.g. PLST-2602" required />
        </div>
        <div>
          <MeyLabel htmlFor="lot-qty">Quantity</MeyLabel>
          <MeyInput id="lot-qty" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" required />
        </div>
        <div>
          <MeyLabel htmlFor="lot-cost">Cost per unit ($)</MeyLabel>
          <MeyInput id="lot-cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0.00" />
        </div>
      </div>
      <div>
        <MeyLabel htmlFor="lot-supplier">Supplier</MeyLabel>
        <MeyInput id="lot-supplier" value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Who delivered it" />
      </div>
      <div>
        <MeyButton type="submit" disabled={busy || !lotCode.trim() || !(Number(qty) > 0)}>
          {busy ? "Receiving…" : "Receive lot"}
        </MeyButton>
      </div>
      {error ? <p className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p className="text-sm" style={{ color: "var(--mey-success)" }}>{done}</p> : null}
    </form>
  );
}
