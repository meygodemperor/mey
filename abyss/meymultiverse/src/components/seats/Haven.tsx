"use client";

/**
 * Haven seat — planes you name, places pinned to them, and the atlas
 * that plots the pins. A place with no pin is a checker finding (C7).
 */
import { useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { useBible } from "@/lib/use-bible";
import { placesStore, planesStore, kickFlush, nowIso, newId } from "@/lib/stores";
import { createEntry, removeRow } from "@/lib/write-helpers";
import { AreaField, SelectField, TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader } from "@/components/Plate";

function Gate({ ready, hasWs, children }: { ready: boolean; hasWs: boolean; children: React.ReactNode }) {
  if (!ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!hasWs) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — planes belong to a workspace.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

export function HavenPlanesPage() {
  const bible = useBible();
  const [planeName, setPlaneName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [planeId, setPlaneId] = useState("");
  const [pinEntry, setPinEntry] = useState("");
  const [pinPlane, setPinPlane] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const placeEntries = bible.entries.filter((e) => e.kind === "place");
  const pinByEntry = new Map(bible.places.map((p) => [p.entry_id, p]));
  const planeNameOf = (pid: string | null) => bible.planes.find((p) => p.id === pid)?.name ?? null;

  async function addPlane(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !planeName.trim()) return;
    const now = nowIso();
    await planesStore.write({ id: newId(), workspace_id: bible.workspaceId, name: planeName.trim(), created_at: now, updated_at: now });
    kickFlush();
    setPlaneName("");
    setNotice("Plane named — pin a place to it below.");
  }

  async function createPlace(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !title.trim()) return;
    const entry = await createEntry({ workspaceId: bible.workspaceId, kind: "place", title: title.trim(), body: body.trim(), status: "mapped" });
    const now = nowIso();
    await placesStore.write({
      id: newId(), workspace_id: bible.workspaceId, entry_id: entry.id,
      plane_id: planeId || null, created_at: now, updated_at: now,
    });
    kickFlush();
    setTitle(""); setBody("");
    setNotice(planeId ? "Place plotted on its plane." : "Place filed without a plane — the checker will flag it (C7) until you pin it.");
  }

  async function savePin(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !pinEntry) return;
    const existing = pinByEntry.get(pinEntry);
    const now = nowIso();
    await placesStore.write({
      id: existing?.id ?? newId(), workspace_id: bible.workspaceId, entry_id: pinEntry,
      plane_id: pinPlane || null,
      created_at: existing?.created_at ?? now, updated_at: now,
    });
    kickFlush();
    setNotice("Pin moved.");
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Earth · Haven — Planes &amp; Places" title="Name a plane, pin the place">
        Places are bible entries; Haven is where they land. Every place belongs to a plane you named.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        {notice ? <p className="mm-muted" style={{ margin: 0 }}>{notice}</p> : null}
        <div className="mm-plate">
          <PlateLabel folio="Planes">Planes you have named · {bible.planes.length}</PlateLabel>
          {bible.planes.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".35rem" }}>
              {bible.planes.map((pl) => (
                <li key={pl.id} className="mm-rowline">
                  <span className="mm-name">{pl.name}</span>
                  <span className="mm-nums mm-muted">{bible.places.filter((p) => p.plane_id === pl.id).length} pinned</span>
                  {bible.canEdit ? (
                    <MeyButton type="button" size="sm" variant="ghost" onClick={() => { void removeRow("planes", pl.id, bible.workspaceId ?? ""); }}>Unname</MeyButton>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No planes named yet — the form below names your first.</p>
          )}
          {bible.canEdit ? (
            <form onSubmit={addPlane} className="mm-actions" style={{ marginTop: ".9rem" }}>
              <TextField id="plane-name" label="New plane" value={planeName} onChange={setPlaneName} placeholder="The Saltmarsh" />
              <MeyButton type="submit" disabled={!planeName.trim()}>Name plane</MeyButton>
            </form>
          ) : null}
        </div>

        <div className="mm-plate">
          <PlateLabel folio="Places">Places · {placeEntries.length}</PlateLabel>
          {placeEntries.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".35rem" }}>
              {placeEntries.map((e) => {
                const pin = pinByEntry.get(e.id);
                const plane = pin ? planeNameOf(pin.plane_id) : null;
                return (
                  <li key={e.id} className="mm-rowline">
                    <span className="mm-name">{e.title}</span>
                    <span className="mm-nums mm-muted">{plane ? `PINNED · ${plane.toUpperCase()}` : "UNPINNED"}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No places filed yet — a place is an entry of kind Place, pinned here.</p>
          )}
        </div>

        {bible.canEdit ? (
          <>
            <form onSubmit={createPlace} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
              <PlateLabel folio="Plot">Plot a place</PlateLabel>
              <div className="mm-form-grid cols-2">
                <TextField id="place-title" label="Place name" value={title} onChange={setTitle} />
                <SelectField id="place-plane" label="Plane" value={planeId} onChange={setPlaneId}>
                  <option value="">No plane yet</option>
                  {bible.planes.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}
                </SelectField>
              </div>
              <AreaField id="place-body" label="Notes" value={body} onChange={setBody} rows={3} />
              <div className="mm-actions"><MeyButton type="submit" disabled={!title.trim()}>Plot place</MeyButton></div>
            </form>

            <form onSubmit={savePin} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
              <PlateLabel folio="Pin">Move a pin</PlateLabel>
              <div className="mm-form-grid cols-2">
                <SelectField id="pin-entry" label="Place" value={pinEntry} onChange={setPinEntry}>
                  <option value="">Choose…</option>
                  {placeEntries.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
                </SelectField>
                <SelectField id="pin-plane" label="Plane" value={pinPlane} onChange={setPinPlane}>
                  <option value="">No plane</option>
                  {bible.planes.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}
                </SelectField>
              </div>
              <div className="mm-actions"><MeyButton type="submit" disabled={!pinEntry}>Move pin</MeyButton></div>
            </form>
          </>
        ) : null}
      </Gate>
    </div>
  );
}

function hash01(id: string, salt: number): number {
  let h = salt * 2654435761;
  for (let i = 0; i < id.length; i += 1) h = ((h ^ id.charCodeAt(i)) * 40503) >>> 0;
  return (h % 10000) / 10000;
}

export function HavenAtlasPage() {
  const bible = useBible();
  const W = 820;
  const H = 520;
  const cx = W / 2;
  const cy = H / 2;
  const placeEntries = bible.entries.filter((e) => e.kind === "place");
  const pinByEntry = new Map(bible.places.map((p) => [p.entry_id, p]));
  const planeIndex = new Map(bible.planes.map((p, i) => [p.id, i]));

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Earth · Haven — Atlas" title="The atlas pins">
        One ring per plane, pins plotted from the place entries themselves. Pin a place in Planes
        and watch it land here.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate mm-ruled">
          <PlateLabel folio="Atlas">Pins · {placeEntries.length} places · {bible.planes.length} planes</PlateLabel>
          {placeEntries.length ? (
            <svg viewBox={`0 0 ${W} ${H}`} className="mm-graph-svg" role="img" aria-label={`Atlas with ${placeEntries.length} place pins`}>
              {bible.planes.map((pl, i) => (
                <g key={pl.id}>
                  <circle cx={cx} cy={cy} r={80 + i * 62} fill="none" stroke="var(--mey-line-strong)" strokeWidth={1} opacity={0.7} />
                  <text x={cx + 12} y={cy - (80 + i * 62) + 16} fontSize={12} fill="var(--mey-accent)" fontFamily="var(--mey-font-label)" letterSpacing={2}>
                    {pl.name.toUpperCase()}
                  </text>
                </g>
              ))}
              {placeEntries.map((e) => {
                const pin = pinByEntry.get(e.id);
                const ring = pin?.plane_id ? (planeIndex.get(pin.plane_id) ?? 0) : -1;
                const r = ring < 0 ? 34 : 80 + ring * 62;
                const a = hash01(e.id, ring + 3) * Math.PI * 2;
                const rr = r + (hash01(e.id, 17) - 0.5) * 36;
                const x = cx + Math.cos(a) * rr * 1.45;
                const y = cy + Math.sin(a) * rr;
                return (
                  <g key={e.id}>
                    <circle cx={x} cy={y} r={ring < 0 ? 4 : 6} fill={ring < 0 ? "var(--mey-text-muted)" : "var(--mey-accent)"} stroke="var(--mey-bg)" strokeWidth={1.5} />
                    <text x={x} y={y - 10} textAnchor="middle" fontSize={12.5} fill="var(--mey-text)" fontFamily="Georgia, serif">
                      {e.title.length > 24 ? `${e.title.slice(0, 23)}…` : e.title}
                    </text>
                  </g>
                );
              })}
              <circle cx={cx} cy={cy} r={4} fill="var(--mey-accent2)" />
            </svg>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No pins yet — plot a place in Planes &amp; Places and it lands on this chart.</p>
          )}
          <p className="mm-nums mm-muted" style={{ marginBottom: 0 }}>
            {bible.planes.map((pl) => `${pl.name.toUpperCase()} ${bible.places.filter((p) => p.plane_id === pl.id).length}`).join(" · ") || "NO PLANES"}
            {placeEntries.some((e) => !pinByEntry.get(e.id)?.plane_id) ? " · UNPINNED AT CENTRE" : ""}
          </p>
        </div>
      </Gate>
    </div>
  );
}
