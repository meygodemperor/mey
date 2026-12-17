"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { postJson } from "./post";
import type { Shelter, StockItem } from "@/lib/board-types";

const selectStyle = {
  borderColor: "var(--mey-line-strong)",
  background: "var(--mey-surface)",
  color: "var(--mey-text)",
  borderRadius: "0.375rem",
} as React.CSSProperties;
const selectCls = "h-10 w-full border px-3 text-sm outline-none";

export function ShelterMovementForm({ shelters }: { shelters: Shelter[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(false);
    const fd = new FormData(e.currentTarget);
    const res = await postJson("/api/movements", {
      kind: "shelter",
      shelter_id: String(fd.get("shelter_id") ?? ""),
      delta_beds: Number(fd.get("delta_beds") ?? 0),
      reason: String(fd.get("reason") ?? ""),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(true);
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <MeyLabel htmlFor="sm-shelter">Shelter</MeyLabel>
          <select id="sm-shelter" name="shelter_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose shelter</option>
            {shelters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="grid gap-2"><MeyLabel htmlFor="sm-delta">Beds in (+) / out (−)</MeyLabel><MeyInput id="sm-delta" name="delta_beds" required type="number" step={1} placeholder="e.g. 40 or -12" /></div>
        <div className="grid gap-2"><MeyLabel htmlFor="sm-reason">Reason</MeyLabel><MeyInput id="sm-reason" name="reason" placeholder="Intake / rehoused / transfer" /></div>
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>Occupancy updated from the movement record.</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Record bed movement"}</MeyButton></div>
    </form>
  );
}

export function StockMovementForm({ items, shelters }: { items: StockItem[]; shelters: Shelter[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(false);
    const fd = new FormData(e.currentTarget);
    const res = await postJson("/api/movements", {
      kind: "stock",
      item_id: String(fd.get("item_id") ?? ""),
      shelter_id: String(fd.get("shelter_id") ?? "") || null,
      delta_qty: Number(fd.get("delta_qty") ?? 0),
      reason: String(fd.get("reason") ?? ""),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(true);
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-2">
          <MeyLabel htmlFor="km-item">Stock item</MeyLabel>
          <select id="km-item" name="item_id" required className={selectCls} style={selectStyle} defaultValue="">
            <option value="" disabled>Choose item</option>
            {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
        </div>
        <div className="grid gap-2">
          <MeyLabel htmlFor="km-shelter">Shelter (optional)</MeyLabel>
          <select id="km-shelter" name="shelter_id" className={selectCls} style={selectStyle} defaultValue="">
            <option value="">Depot / in transit</option>
            {shelters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="grid gap-2"><MeyLabel htmlFor="km-delta">In (+) / out (−)</MeyLabel><MeyInput id="km-delta" name="delta_qty" required type="number" step="any" placeholder="e.g. 500 or -120" /></div>
        <div className="grid gap-2"><MeyLabel htmlFor="km-reason">Reason</MeyLabel><MeyInput id="km-reason" name="reason" placeholder="Issued to shelter…" /></div>
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}
      {done ? <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-success)" }}>Stock level updated from the movement record.</p> : null}
      <div><MeyButton type="submit" disabled={busy}>{busy ? "Recording…" : "Record stock movement"}</MeyButton></div>
    </form>
  );
}
