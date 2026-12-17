"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTable, MeyTag, MeyTextarea } from "@meymatrix/ui";
import { useRouter as useNavRouter } from "next/navigation";
import { PART_KINDS, type Budgets, type Design, type DesignPart, type Part } from "@/lib/board-types";
import { deriveBudgets } from "@/lib/simulate";
import { setDesignQty } from "@/lib/offline";
import { formatMetric } from "@/lib/format";

interface Props {
  designs: Design[];
  parts: Part[];
  composition: DesignPart[];
  selectedId: string | null;
}

export default function DesignStudio({ designs, parts, composition, selectedId }: Props) {
  const router = useNavRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Optimistic local quantities per part for the selected design.
  const [qtyOverride, setQtyOverride] = useState<Record<string, number>>({});

  const selected = designs.find((d) => d.id === selectedId) ?? designs[0] ?? null;
  const linesFor = (designId: string) =>
    composition
      .filter((l) => l.design_id === designId)
      .map((l) => ({ part_id: l.part_id, qty: qtyOverride[l.part_id] ?? l.qty }));

  const budgets: Budgets | null = useMemo(
    () => (selected ? deriveBudgets(parts, linesFor(selected.id)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parts, composition, selected, qtyOverride],
  );

  async function postDesigns(body: Record<string, unknown>): Promise<Response> {
    return fetch("/api/designs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  async function changeQty(partId: string, nextQty: number) {
    if (!selected) return;
    setQtyOverride((q) => ({ ...q, [partId]: nextQty }));
    setError(null);
    setNotice(null);
    const outcome = await setDesignQty(selected.id, partId, nextQty);
    if (outcome === "queued") setNotice("Offline — edit queued in the outbox and will sync on reconnect.");
    else router.refresh();
  }

  async function createDesign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await postDesigns({
        action: "create",
        name: String(fd.get("name") ?? ""),
        summary: String(fd.get("summary") ?? ""),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `failed (${res.status})`);
      }
      const j = (await res.json()) as { design: Design };
      e.currentTarget.reset();
      router.push(`/probes?design=${j.design.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function revise() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await postDesigns({ action: "revise", from_id: selected.id });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `failed (${res.status})`);
      }
      const j = (await res.json()) as { design: Design };
      router.push(`/probes?design=${j.design.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus() {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await postDesigns({
        action: "status",
        design_id: selected.id,
        status: selected.status === "draft" ? "review" : "draft",
      });
      if (!res.ok) throw new Error(`failed (${res.status})`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function addPart(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const payload: Record<string, string> = {};
    for (const [k, v] of fd.entries()) payload[k] = String(v);
    try {
      const res = await fetch("/api/parts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `failed (${res.status})`);
      }
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const field = "grid gap-1.5";
  const qtyOf = (partId: string) => {
    if (!selected) return 0;
    return qtyOverride[partId] ?? composition.find((l) => l.design_id === selected.id && l.part_id === partId)?.qty ?? 0;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="flex flex-col gap-6">
        <MeyCard>
          <h2 className="m-0 text-lg font-bold">Your designs</h2>
          {designs.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No designs yet — sketch the first probe below. Budgets derive from its parts list.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2 p-0">
              {designs.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2">
                  <Link
                    href={`/probes?design=${d.id}`}
                    className="font-semibold underline-offset-4 hover:underline"
                    aria-current={selected?.id === d.id ? "page" : undefined}
                    style={{ color: d.id === selected?.id ? "var(--mey-accent)" : "var(--mey-text)" }}
                  >
                    {d.name} <span className="font-mono text-xs opacity-70">rev {d.revision}</span>
                  </Link>
                  <MeyTag variant={d.status === "review" ? "default" : "secondary"}>{d.status}</MeyTag>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={createDesign} className="mt-4 grid gap-3 border-t pt-4" style={{ borderColor: "var(--mey-line)" }}>
            <div className={field}>
              <MeyLabel htmlFor="d-name">New design name</MeyLabel>
              <MeyInput id="d-name" name="name" required placeholder="e.g. Seedling-2" />
            </div>
            <div className={field}>
              <MeyLabel htmlFor="d-summary">Summary</MeyLabel>
              <MeyInput id="d-summary" name="summary" placeholder="What this revision is for…" />
            </div>
            <MeyButton type="submit" disabled={busy}>
              {busy ? "Working…" : "Create design"}
            </MeyButton>
          </form>
        </MeyCard>

        <MeyCard>
          <h2 className="m-0 text-lg font-bold">Parts catalogue (yours)</h2>
          {parts.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Empty — add the first part below, then compose it into a design.
            </p>
          ) : (
            <MeyTable
              caption="Your parts"
              columns={[
                { key: "name", label: "Part" },
                { key: "kind", label: "Kind" },
                { key: "mass", label: "Mass kg", align: "end" },
                { key: "power", label: "Power W", align: "end" },
                { key: "compute", label: "GFLOPS", align: "end" },
              ]}
              rows={parts.map((p) => ({
                name: p.name,
                kind: p.kind,
                mass: formatMetric(p.mass_kg),
                power: formatMetric(p.power_w),
                compute: formatMetric(p.compute_gflops),
              }))}
            />
          )}
          <form onSubmit={addPart} className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2" style={{ borderColor: "var(--mey-line)" }}>
            <div className={field}>
              <MeyLabel htmlFor="p-name">Part name *</MeyLabel>
              <MeyInput id="p-name" name="name" required placeholder="e.g. Brayton Loop 12" />
            </div>
            <div className={field}>
              <MeyLabel htmlFor="p-kind">Kind</MeyLabel>
              <MeySelect id="p-kind" name="kind" defaultValue="structure">
                {PART_KINDS.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </MeySelect>
            </div>
            <div className={field}>
              <MeyLabel htmlFor="p-mass">Mass (kg) *</MeyLabel>
              <MeyInput id="p-mass" name="mass_kg" type="number" step="any" min="0" required />
            </div>
            <div className={field}>
              <MeyLabel htmlFor="p-power">Power (W)</MeyLabel>
              <MeyInput id="p-power" name="power_w" type="number" step="any" min="0" defaultValue="0" />
            </div>
            <div className={field}>
              <MeyLabel htmlFor="p-compute">Compute (GFLOPS)</MeyLabel>
              <MeyInput id="p-compute" name="compute_gflops" type="number" step="any" min="0" defaultValue="0" />
            </div>
            <div className={field}>
              <MeyLabel htmlFor="p-cost">Cost units</MeyLabel>
              <MeyInput id="p-cost" name="cost_units" type="number" step="any" min="0" defaultValue="0" />
            </div>
            <div className={`${field} sm:col-span-2`}>
              <MeyLabel htmlFor="p-notes">Notes</MeyLabel>
              <MeyTextarea id="p-notes" name="notes" rows={2} />
            </div>
            <div className="sm:col-span-2">
              <MeyButton type="submit" variant="secondary" disabled={busy}>
                Add part
              </MeyButton>
            </div>
          </form>
        </MeyCard>
      </div>

      <div className="flex flex-col gap-6">
        {selected && budgets ? (
          <>
            <MeyCard>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="m-0 text-xl font-bold">
                    {selected.name} <span className="font-mono text-sm font-normal opacity-70">rev {selected.revision}</span>
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                    {selected.summary || "Derived budgets below — computed from the parts list, never typed."}
                  </p>
                </div>
                <div className="flex gap-2">
                  <MeyButton variant="secondary" size="sm" disabled={busy} onClick={() => void toggleStatus()}>
                    {selected.status === "draft" ? "Send to review" : "Back to draft"}
                  </MeyButton>
                  <MeyButton size="sm" disabled={busy} onClick={() => void revise()}>
                    New revision
                  </MeyButton>
                </div>
              </div>
              <MeyTable
                caption="Derived budgets"
                columns={[
                  { key: "metric", label: "Metric" },
                  { key: "value", label: "Derived value", align: "end" },
                ]}
                rows={[
                  { metric: "Mass", value: `${formatMetric(budgets.mass_kg)} kg` },
                  { metric: "Power generated", value: `${formatMetric(budgets.power_generated_w)} W` },
                  { metric: "Power draw", value: `${formatMetric(budgets.power_draw_w)} W` },
                  { metric: "Power margin", value: `${formatMetric(budgets.power_margin_w)} W` },
                  { metric: "Compute", value: `${formatMetric(budgets.compute_gflops)} GFLOPS` },
                  { metric: "Cost", value: `${formatMetric(budgets.cost_units)} units` },
                  { metric: "Parts aboard", value: formatMetric(budgets.part_count) },
                ]}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {(Object.entries(budgets.counts) as [string, number][])
                  .filter(([, n]) => n > 0)
                  .map(([kind, n]) => (
                    <MeyTag key={kind} variant="outline">
                      {kind} ×{n}
                    </MeyTag>
                  ))}
              </div>
            </MeyCard>

            <MeyCard>
              <h2 className="m-0 text-lg font-bold">Composition — {selected.name} rev {selected.revision}</h2>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                Quantities save immediately; offline they queue in the outbox and sync on reconnect.
              </p>
              {parts.length === 0 ? (
                <p className="mt-3 text-sm">Add a part to the catalogue first.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2 p-0">
                  {parts.map((p) => {
                    const qty = qtyOf(p.id);
                    return (
                      <li key={p.id} className="flex items-center justify-between gap-3 border-b pb-2" style={{ borderColor: "var(--mey-line)" }}>
                        <span>
                          <span className="font-semibold">{p.name}</span>{" "}
                          <span className="font-mono text-xs opacity-70">
                            {p.kind} · {formatMetric(p.mass_kg)} kg
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <MeyButton variant="ghost" size="sm" aria-label={`Decrease ${p.name}`} disabled={qty <= 0} onClick={() => void changeQty(p.id, qty - 1)}>
                            −
                          </MeyButton>
                          <span className="min-w-8 text-center font-mono" aria-label={`Quantity of ${p.name}`}>{qty}</span>
                          <MeyButton variant="ghost" size="sm" aria-label={`Increase ${p.name}`} onClick={() => void changeQty(p.id, qty + 1)}>
                            +
                          </MeyButton>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </MeyCard>
          </>
        ) : (
          <MeyCard>
            <p className="m-0 text-sm">Select or create a design to derive its budgets.</p>
          </MeyCard>
        )}
        {notice ? <p className="m-0 text-sm">{notice}</p> : null}
        {error ? (
          <p role="alert" className="m-0 text-sm">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
