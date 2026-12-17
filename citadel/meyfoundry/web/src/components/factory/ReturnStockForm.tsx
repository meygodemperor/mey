"use client";

/**
 * ReturnStockForm — shipped kit comes back: damaged, wrong fit or
 * recalled gear returns to available stock through the
 * meyfoundry_return_stock RPC (ledger 'return' rows, attribution-
 * stamped with the reason). Only the order's hero or the forgemaster
 * sees it; quantities are capped server-side at consumed-minus-
 * returned per material.
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import type { OrderView } from "@/lib/board-types";
import { newOpId } from "@/lib/offline";

export default function ReturnStockForm({
  order,
  canReturn,
}: {
  order: OrderView;
  canReturn: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [qtys, setQtys] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (!canReturn) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const lines = order.lines
        .map((l) => ({ material_id: l.material_id, qty: Number(qtys[l.id] ?? 0) }))
        .filter((l) => l.qty > 0);
      if (lines.length === 0) throw new Error("Enter a quantity to return.");
      const res = await fetch("/api/materials", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "return",
          order_id: order.id,
          reason: reason.trim(),
          client_op_id: newOpId(),
          lines,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "The return was refused.");
      setDone("Stock returned to the shelves — on-hand updated from the ledger.");
      setQtys({});
      setReason("");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The return was refused.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-4">
        <MeyButton size="sm" variant="outline" onClick={() => setOpen(true)}>
          Return stock
        </MeyButton>
        {done ? (
          <p className="mt-2 text-xs" style={{ color: "var(--mey-success)" }}>{done}</p>
        ) : null}
      </div>
    );
  }

  return (
    <form className="mt-4 flex flex-col gap-3" onSubmit={onSubmit}>
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Damaged, wrong fit or recalled — quantities returned go back to available stock.
      </p>
      {order.lines.map((l) => (
        <div key={l.id} className="flex items-end gap-2">
          <div className="min-w-40 flex-1">
            <MeyLabel htmlFor={`ret-${l.id}`}>{l.material_name} (built {l.qty} {l.unit})</MeyLabel>
            <MeyInput
              id={`ret-${l.id}`}
              inputMode="decimal"
              value={qtys[l.id] ?? ""}
              onChange={(e) => setQtys((q) => ({ ...q, [l.id]: e.target.value }))}
              placeholder="0"
            />
          </div>
        </div>
      ))}
      <div>
        <MeyLabel htmlFor={`ret-reason-${order.id}`}>Reason</MeyLabel>
        <MeyInput
          id={`ret-reason-${order.id}`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Fastener tore on fitting"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <MeyButton type="submit" size="sm" disabled={busy}>
          {busy ? "Returning…" : "Return to stock"}
        </MeyButton>
        <MeyButton type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </MeyButton>
      </div>
      {error ? <p className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
    </form>
  );
}
