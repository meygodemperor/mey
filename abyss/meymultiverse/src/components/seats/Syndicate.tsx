"use client";

/**
 * Syndicate seat — the bible itself: entries of every kind, the
 * relationship graph derived from drawn lines, and FTS search.
 */
import { useEffect, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { useBible } from "@/lib/use-bible";
import { entriesStore, kickFlush, nowIso } from "@/lib/stores";
import { createEntry, removeRow } from "@/lib/write-helpers";
import { AreaField, SelectField, TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader } from "@/components/Plate";
import type { EntryKind, EntryRow } from "@/lib/board-types";

const KINDS: EntryKind[] = ["character", "place", "faction", "artefact", "event", "org"];
const KIND_LABEL: Record<EntryKind, string> = {
  character: "Character", place: "Place", faction: "Faction", artefact: "Artefact", event: "Event", org: "Organisation",
};

function Gate({ ready, hasWs, children }: { ready: boolean; hasWs: boolean; children: React.ReactNode }) {
  if (!ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!hasWs) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — the bible belongs to a workspace.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

export function SyndicateBiblePage() {
  const bible = useBible();
  const [filter, setFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // create form
  const [cKind, setCKind] = useState<EntryKind>("faction");
  const [cTitle, setCTitle] = useState("");
  const [cBody, setCBody] = useState("");

  const counts = new Map<string, number>();
  for (const e of bible.entries) counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
  const visible = bible.entries
    .filter((e) => filter === "all" || e.kind === filter)
    .sort((a, b) => a.title.localeCompare(b.title));
  const selected: EntryRow | undefined = bible.entries.find((e) => e.id === selectedId);

  useEffect(() => {
    if (selected) { setTitle(selected.title); setBody(selected.body); setStatus(selected.status); setSaved(null); setConfirmDelete(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function saveSelected(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    await entriesStore.write({ ...selected, title: title.trim() || selected.title, body, status, updated_at: nowIso() });
    kickFlush();
    setSaved("Filed — the bible, graph and search all read this same row.");
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !cTitle.trim()) return;
    const row = await createEntry({ workspaceId: bible.workspaceId, kind: cKind, title: cTitle.trim(), body: cBody.trim(), status: "filed" });
    setCTitle(""); setCBody("");
    setSelectedId(row.id);
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Water · Syndicate — Bible" title="One bible, every entry">
        Heroes, places, factions, artefacts, events: one spine of entries that the graph,
        calendar, checker and search all read.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate">
          <PlateLabel folio="Index">Entries · {bible.entries.length}</PlateLabel>
          <div className="mm-chips" style={{ marginBottom: ".8rem" }}>
            <MeyButton type="button" size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All {bible.entries.length}</MeyButton>
            {KINDS.map((k) => (
              <MeyButton key={k} type="button" size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)}>
                {KIND_LABEL[k]} {counts.get(k) ?? 0}
              </MeyButton>
            ))}
          </div>
          {visible.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".35rem" }}>
              {visible.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(e.id)}
                    style={{ background: "none", border: 0, padding: 0, cursor: "pointer", textAlign: "left", color: "var(--mey-text)", fontWeight: e.id === selectedId ? 700 : 400 }}
                  >
                    <span className="mm-name">{e.title}</span>{" "}
                    <span className="mm-nums mm-muted">· {KIND_LABEL[e.kind].toUpperCase()}{e.status ? ` · ${e.status.toUpperCase()}` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>Nothing filed under this kind yet.</p>
          )}
        </div>

        {selected ? (
          <form onSubmit={saveSelected} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio="Entry">{KIND_LABEL[selected.kind]} — {selected.title}</PlateLabel>
            <div className="mm-form-grid cols-2">
              <TextField id="entry-title" label="Title" value={title} onChange={setTitle} disabled={!bible.canEdit} />
              <TextField id="entry-status" label="Status note" value={status} onChange={setStatus} disabled={!bible.canEdit} />
            </div>
            <AreaField id="entry-body" label="Notes" value={body} onChange={setBody} rows={5} disabled={!bible.canEdit} />
            <div className="mm-actions">
              <MeyButton type="submit" disabled={!bible.canEdit}>Save entry</MeyButton>
              {!confirmDelete ? (
                <MeyButton type="button" variant="ghost" disabled={!bible.canEdit} onClick={() => setConfirmDelete(true)}>Delete entry…</MeyButton>
              ) : (
                <>
                  <span>Delete “{selected.title}”? Lines to it will dangle and the checker will say so.</span>
                  <MeyButton type="button" variant="outline" disabled={!bible.canEdit}
                    onClick={async () => { await removeRow("entries", selected.id, bible.workspaceId ?? ""); setSelectedId(null); }}>Yes, delete</MeyButton>
                  <MeyButton type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</MeyButton>
                </>
              )}
            </div>
            {saved ? <p className="mm-muted" style={{ margin: 0 }}>{saved}</p> : null}
            {!selected.body.trim() ? <p className="mm-muted" style={{ margin: 0 }}>An entry with no notes is a finding waiting for the Council checker (C7).</p> : null}
          </form>
        ) : null}

        {bible.canEdit ? (
          <form onSubmit={create} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio="File">File a new entry</PlateLabel>
            <div className="mm-form-grid cols-2">
              <SelectField id="new-kind" label="Kind" value={cKind} onChange={(v) => setCKind(v as EntryKind)}>
                {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
              </SelectField>
              <TextField id="new-title" label="Title" value={cTitle} onChange={setCTitle} />
            </div>
            <AreaField id="new-body" label="Notes" value={cBody} onChange={setCBody} rows={3} />
            <div className="mm-actions"><MeyButton type="submit" disabled={!cTitle.trim()}>File entry</MeyButton></div>
          </form>
        ) : null}
      </Gate>
    </div>
  );
}

export function SyndicateGraphPage() {
  const bible = useBible();
  const W = 860;
  const H = 540;
  const cx = W / 2;
  const cy = H / 2;
  const kindRing: Record<string, number> = { character: 0, place: 1, faction: 2, artefact: 2, event: 3, org: 2 };
  const byKindCount = new Map<string, number>();
  const pos = new Map<string, { x: number; y: number }>();
  for (const e of bible.entries) {
    const ring = kindRing[e.kind] ?? 2;
    const idx = byKindCount.get(e.kind) ?? 0;
    byKindCount.set(e.kind, idx + 1);
    const sameKindTotal = bible.entries.filter((x) => x.kind === e.kind).length;
    const a = (idx / Math.max(1, sameKindTotal)) * Math.PI * 2 - Math.PI / 2 + ring * 0.35;
    const r = 78 + ring * 62;
    pos.set(e.id, { x: cx + Math.cos(a) * r * 1.35, y: cy + Math.sin(a) * r });
  }
  const rels = bible.relationships.filter((r) => r.from_entry_id && r.to_entry_id && pos.has(r.from_entry_id) && pos.has(r.to_entry_id));

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Water · Syndicate — Graph" title="Lines between plotted points">
        Every relationship you drew, plotted. Ring by kind: characters innermost, events outermost.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate mm-ruled">
          <PlateLabel folio="Chart">Relationship graph · {rels.length} lines · {bible.entries.length} entries</PlateLabel>
          {bible.entries.length ? (
            <svg viewBox={`0 0 ${W} ${H}`} className="mm-graph-svg" role="img" aria-label={`Graph of ${bible.entries.length} entries and ${rels.length} relationships`}>
              {[0, 1, 2, 3].map((i) => (
                <ellipse key={i} cx={cx} cy={cy} rx={(78 + i * 62) * 1.35} ry={78 + i * 62} fill="none" stroke="var(--mey-line-strong)" strokeWidth={0.8} opacity={0.55} />
              ))}
              {rels.map((r) => {
                const a = pos.get(r.from_entry_id ?? "")!;
                const b = pos.get(r.to_entry_id ?? "")!;
                return (
                  <g key={r.id}>
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--mey-accent2)" strokeWidth={1.4} opacity={0.85} />
                    <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 5} textAnchor="middle" fontSize={11} fill="var(--mey-text-muted)" fontFamily="var(--mey-font-label)">{r.label}</text>
                  </g>
                );
              })}
              {bible.entries.map((e) => {
                const p = pos.get(e.id)!;
                const fill = e.kind === "character" ? "var(--mey-accent)" : "var(--mey-accent2)";
                return (
                  <g key={e.id}>
                    <circle cx={p.x} cy={p.y} r={e.kind === "character" ? 7 : 5.5} fill={fill} stroke="var(--mey-bg)" strokeWidth={1.5} />
                    <text x={p.x} y={p.y + 20} textAnchor="middle" fontSize={12} fill="var(--mey-text)" fontFamily="Georgia, serif">
                      {e.title.length > 22 ? `${e.title.slice(0, 21)}…` : e.title}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>An empty chart. File entries in the Bible plate and draw lines in the Hero seat — the graph plots itself.</p>
          )}
          <p className="mm-nums mm-muted" style={{ marginBottom: 0 }}>
            {KINDS.map((k) => `${KIND_LABEL[k].toUpperCase()} ${bible.entries.filter((e) => e.kind === k).length}`).join(" · ")}
          </p>
        </div>
      </Gate>
    </div>
  );
}

interface Hit { id: string; kind: string; title: string; body: string; status: string; updated_at: string; }

export function SyndicateSearchPage() {
  const bible = useBible();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(query: string) {
    if (!bible.workspaceId) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/search?workspaceId=${encodeURIComponent(bible.workspaceId)}&q=${encodeURIComponent(query)}`, { credentials: "same-origin" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Search failed.");
      setHits(data.hits ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { if (bible.workspaceId) void run(""); }, [bible.workspaceId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Water · Syndicate — Search" title="Search the bible by its words">
        Full-text over entry titles and notes, in the workspace database. No words, no hits — the
        recent plate below is all that shows.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <form
          className="mm-plate"
          onSubmit={(e) => { e.preventDefault(); void run(q.trim()); }}
          style={{ display: "grid", gap: "1rem" }}
        >
          <PlateLabel folio="Words">Search plate</PlateLabel>
          <TextField id="search-q" label="Words in the bible" value={q} onChange={setQ} placeholder="brass, bell, ferry…" />
          <div className="mm-actions">
            <MeyButton type="submit" disabled={busy}>{busy ? "Searching…" : "Search"}</MeyButton>
            <MeyButton type="button" variant="ghost" disabled={busy} onClick={() => { setQ(""); void run(""); }}>Recent entries</MeyButton>
          </div>
          {error ? <p role="alert" style={{ margin: 0 }}>{error}</p> : null}
        </form>
        <div className="mm-plate">
          <PlateLabel folio="Hits">{hits ? `${hits.length} hit${hits.length === 1 ? "" : "s"}${q.trim() ? ` for “${q.trim()}”` : " — recently edited"}` : "Hits"}</PlateLabel>
          {hits === null ? (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No search run yet.</p>
          ) : hits.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".6rem" }}>
              {hits.map((h) => (
                <li key={h.id}>
                  <span className="mm-name" style={{ fontSize: "1.05rem" }}>{h.title}</span>{" "}
                  <span className="mm-nums mm-muted">· {h.kind.toUpperCase()}</span>
                  <div className="mm-muted" style={{ maxWidth: "46rem" }}>{h.body.length > 180 ? `${h.body.slice(0, 177)}…` : h.body}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No entry carries those words. The bible is silent, not wrong.</p>
          )}
        </div>
      </Gate>
    </div>
  );
}
