"use client";

/**
 * Academy seat — the power menu the owner writes (each power with ranked
 * tiers and costs), and the one points pool heroes buy from.
 */
import { useEffect, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { useBible } from "@/lib/use-bible";
import { sanitizeTiers } from "@/lib/composer";
import { powersStore, kickFlush, nowIso, newId } from "@/lib/stores";
import { removeRow } from "@/lib/write-helpers";
import { AreaField, NumberField, TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader, StatColumns } from "@/components/Plate";
import type { Tier } from "@/lib/board-types";

function Gate({ ready, hasWs, children }: { ready: boolean; hasWs: boolean; children: React.ReactNode }) {
  if (!ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!hasWs) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — name your world, then write your power menu.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

interface Draft { id: string | null; name: string; description: string; provenance: string; tiers: Tier[]; }

export function AcademyMenuPage() {
  const bible = useBible();
  const [draft, setDraft] = useState<Draft>({ id: null, name: "", description: "", provenance: "", tiers: [{ label: "First", cost: 5 }] });
  const [saved, setSaved] = useState<string | null>(null);
  const [errors, setErrors] = useState<string | null>(null);

  useEffect(() => {
    setDraft({ id: null, name: "", description: "", provenance: "", tiers: [{ label: "First", cost: 5 }] });
    setSaved(null); setErrors(null);
  }, [bible.workspaceId]);

  function editPower(id: string) {
    const p = bible.powers.find((x) => x.id === id);
    if (!p) return;
    setDraft({ id: p.id, name: p.name, description: p.description, provenance: p.provenance, tiers: (p.tiers ?? []).map((t) => ({ ...t })) });
    setSaved(null); setErrors(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId) return;
    const tiers = sanitizeTiers(draft.tiers);
    if (!draft.name.trim()) { setErrors("Give the power a name first."); return; }
    if (!tiers.length) { setErrors("A power needs at least one tier with a label and a cost."); return; }
    const now = nowIso();
    const existing = draft.id ? bible.powers.find((p) => p.id === draft.id) : undefined;
    await powersStore.write({
      id: draft.id ?? newId(),
      workspace_id: bible.workspaceId,
      name: draft.name.trim(),
      description: draft.description,
      provenance: draft.provenance,
      tiers,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    });
    kickFlush();
    setSaved(`“${draft.name.trim()}” is on the menu — heroes in the Hero seat can buy its tiers.`);
    if (!draft.id) setDraft({ id: null, name: "", description: "", provenance: "", tiers: [{ label: "First", cost: 5 }] });
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Fire · Academy — Power Menu" title="Write the menu">
        Heroes cannot invent powers. They buy tiers from this menu — so write it once, well.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate">
          <PlateLabel folio="Menu">On the menu · {bible.powers.length}</PlateLabel>
          {bible.powers.length ? (
            <div style={{ display: "grid", gap: ".9rem" }}>
              {bible.powers.map((p) => (
                <div key={p.id} className="mm-rowline" style={{ justifyContent: "space-between", borderBottom: "1px solid var(--mey-line)", paddingBottom: ".6rem" }}>
                  <span>
                    <strong className="mm-name" style={{ fontSize: "1.08rem" }}>{p.name}</strong>
                    <span className="mm-nums mm-muted"> — {(p.tiers ?? []).map((t) => `${t.label} ${t.cost} PTS`).join(" · ")}</span>
                  </span>
                  {bible.canEdit ? (
                    <span className="mm-actions">
                      <MeyButton type="button" size="sm" variant="outline" onClick={() => editPower(p.id)}>Edit</MeyButton>
                      <MeyButton type="button" size="sm" variant="ghost" onClick={() => { void removeRow("powers", p.id, bible.workspaceId ?? ""); }}>Strike</MeyButton>
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>The menu is blank. The form below writes your first power — name, tiers, costs.</p>
          )}
        </div>

        {bible.canEdit ? (
          <form onSubmit={save} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio={draft.id ? "Revise" : "New power"}>{draft.id ? "Revise this power" : "Write a power"}</PlateLabel>
            <div className="mm-form-grid cols-2">
              <TextField id="power-name" label="Power name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} placeholder="e.g. Tide Lifting" />
              <TextField id="power-prov" label="Provenance (training notes)" value={draft.provenance} onChange={(v) => setDraft({ ...draft, provenance: v })} placeholder="Who taught it, learned where" />
            </div>
            <AreaField id="power-desc" label="What it does" value={draft.description} onChange={(v) => setDraft({ ...draft, description: v })} rows={2} />
            <div>
              <p className="mm-plate-label"><span>Tiers</span><span aria-hidden="true" className="mm-rule" /><span>Label · cost in PTS</span></p>
              <div style={{ display: "grid", gap: ".6rem" }}>
                {draft.tiers.map((tier, i) => (
                  <div key={i} className="mm-form-grid cols-2" style={{ alignItems: "end" }}>
                    <TextField id={`tier-label-${i}`} label={`Tier ${i + 1} label`} value={tier.label}
                      onChange={(v) => setDraft({ ...draft, tiers: draft.tiers.map((t, j) => (j === i ? { ...t, label: v } : t)) })} />
                    <NumberField id={`tier-cost-${i}`} label={`Tier ${i + 1} cost (PTS)`} value={tier.cost}
                      onChange={(v) => setDraft({ ...draft, tiers: draft.tiers.map((t, j) => (j === i ? { ...t, cost: Math.max(0, Math.trunc(v) || 0) } : t)) })} />
                  </div>
                ))}
              </div>
              <div className="mm-actions" style={{ marginTop: ".7rem" }}>
                <MeyButton type="button" size="sm" variant="outline"
                  onClick={() => setDraft({ ...draft, tiers: [...draft.tiers, { label: `Tier ${draft.tiers.length + 1}`, cost: 10 }] })}>
                  Add a tier
                </MeyButton>
                {draft.tiers.length > 1 ? (
                  <MeyButton type="button" size="sm" variant="ghost"
                    onClick={() => setDraft({ ...draft, tiers: draft.tiers.slice(0, -1) })}>
                    Remove last tier
                  </MeyButton>
                ) : null}
              </div>
            </div>
            {errors ? <p role="alert" style={{ margin: 0 }}>{errors}</p> : null}
            {saved ? <p className="mm-muted" style={{ margin: 0 }}>{saved}</p> : null}
            <div className="mm-actions">
              <MeyButton type="submit">{draft.id ? "Save revision" : "Put it on the menu"}</MeyButton>
              {draft.id ? (
                <MeyButton type="button" variant="ghost" onClick={() => setDraft({ id: null, name: "", description: "", provenance: "", tiers: [{ label: "First", cost: 5 }] })}>New power instead</MeyButton>
              ) : null}
            </div>
            <p className="mm-muted" style={{ margin: 0 }}>
              Revising a tier cost re-prices every hero who bought it — the totals derive live, and the Council checker will say so if anyone goes over pool.
            </p>
          </form>
        ) : (
          <p className="mm-muted">Viewers read the menu. Editors and owners write it.</p>
        )}
      </Gate>
    </div>
  );
}

export function AcademyPoolPage() {
  const bible = useBible();
  const [pool, setPool] = useState(100);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setPool(bible.pool); }, [bible.pool]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId) return;
    setError(null); setSaved(null);
    const res = await fetch("/api/workspaces", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId: bible.workspaceId, pointsPool: pool }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Only the owner can set the pool."); return; }
    kickFlush();
    setSaved(`Pool reset to ${pool} PTS per hero. Spends re-derive everywhere — run the Council checker if anyone tips over.`);
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Fire · Academy — Points Pool" title="One pool, spent by derivation">
        The pool lives in workspace settings — typed once. Every hero&apos;s spent and remaining are
        worked out from their bought tiers, never typed again.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <StatColumns stats={[
          ["Pool per hero", `${bible.pool} PTS`],
          ["Heroes", String(bible.characters.length)],
          ["Powers on menu", String(bible.powers.length)],
        ]} />
        <div className="mm-plate">
          <PlateLabel folio="Ledger">What the pool has bought</PlateLabel>
          {bible.characters.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".35rem" }}>
              {bible.characters.map((c) => {
                const t = bible.totalsFor(c.id);
                return (
                  <li key={c.id} className="mm-rowline">
                    <span className="mm-name">{bible.entryById.get(c.entry_id)?.title}</span>
                    <span className="mm-nums mm-muted">spent {t.spent} · remaining {t.remaining} PTS{t.overdrawn ? ` · ${t.overage} OVER` : ""}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No heroes yet — the ledger fills as the Hero seat spends.</p>
          )}
        </div>
        {bible.isOwner ? (
          <form onSubmit={save} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio="Set">Set the pool (owner)</PlateLabel>
            <NumberField id="pool" label="Points pool per hero (PTS)" value={pool} onChange={setPool} />
            {error ? <p role="alert" style={{ margin: 0 }}>{error}</p> : null}
            {saved ? <p className="mm-muted" style={{ margin: 0 }}>{saved}</p> : null}
            <div className="mm-actions"><MeyButton type="submit">Reset the pool</MeyButton></div>
          </form>
        ) : (
          <p className="mm-muted">Only the workspace owner sets the pool. The ledger above is derived from bought tiers either way.</p>
        )}
      </Gate>
    </div>
  );
}
