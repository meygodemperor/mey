"use client";

/**
 * Sword seat — finished heroes become engraved orbital cards, issues are
 * pulled together from a spine and exported as PDFs, and the whole bible
 * exports as a bundle. Editing a hero after rendering marks their card
 * stale until it is re-rendered. Preflight blockers reuse the checker
 * catalogue (C1 overdrawn, C8 spine gaps) — never a second rulebook.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { useBible } from "@/lib/use-bible";
import { runChecker } from "@/lib/checker";
import { computeComposer } from "@/lib/composer";
import { issuesStore, kickFlush, nowIso, newId } from "@/lib/stores";
import { TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader, StatColumns } from "@/components/Plate";
import type { CardRow, JobRow } from "@/lib/board-types";

function Gate({ ready, hasWs, children }: { ready: boolean; hasWs: boolean; children: React.ReactNode }) {
  if (!ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!hasWs) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — the press belongs to a workspace.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

interface JobsPayload { jobs: JobRow[]; cards: CardRow[]; urls: Record<string, string>; }

function useJobs(workspaceId: string | null) {
  const [data, setData] = useState<JobsPayload>({ jobs: [], cards: [], urls: {} });
  const reload = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const res = await fetch(`/api/jobs?workspaceId=${encodeURIComponent(workspaceId)}`, { credentials: "same-origin" });
      if (!res.ok) return;
      const json = await res.json();
      setData({ jobs: json.jobs ?? [], cards: json.cards ?? [], urls: json.urls ?? {} });
    } catch {
      /* jobs list is a convenience; rendering still works */
    }
  }, [workspaceId]);
  useEffect(() => { void reload(); }, [reload]);
  return { ...data, reload };
}

async function postJob(body: Record<string, unknown>): Promise<{ url?: string; error?: string }> {
  const res = await fetch("/api/jobs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "The press could not finish that job.");
  return data;
}

function Preflight({ blockers }: { blockers: string[] }) {
  if (!blockers.length) return null;
  return (
    <div className="mm-overage" role="alert">
      <strong>Preflight holds:</strong>
      <ul style={{ margin: ".35rem 0 0", paddingLeft: "1.1rem" }}>
        {blockers.map((b) => <li key={b}>{b}</li>)}
      </ul>
    </div>
  );
}

export function SwordCardsPage() {
  const bible = useBible();
  const jobs = useJobs(bible.workspaceId);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const findings = useMemo(() => runChecker({
    pool: bible.pool, calendar: bible.calendar,
    entries: bible.entries, characters: bible.characters, powers: bible.powers,
    grants: bible.grants, relationships: bible.relationships, places: bible.places,
    events: bible.events, issues: bible.issues,
  }), [bible]);
  const overdrawn = findings.filter((f) => f.rule === "C1");

  const latestCardByCharacter = useMemo(() => {
    const map = new Map<string, CardRow>();
    for (const c of jobs.cards) if (!map.has(c.character_id)) map.set(c.character_id, c);
    return map;
  }, [jobs.cards]);

  async function render(characterId: string) {
    if (!bible.workspaceId) return;
    setBusyId(characterId); setError(null); setNotice(null);
    try {
      const out = await postJob({ kind: "card_png", workspaceId: bible.workspaceId, characterId });
      setNotice("Card struck — opening the plate.");
      void jobs.reload();
      if (out.url) window.open(out.url, "_blank", "noopener");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The press could not strike that card.");
    } finally {
      setBusyId(null);
    }
  }

  const finished = bible.characters.filter((c) => c.finished);
  const others = bible.characters.filter((c) => !c.finished);

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Abyss · Sword — Cards" title="Engraved orbital plates">
        A finished hero, struck as a plate: portrait rings, one tick per bought rank, the derived
        totals along the foot rule. Change the hero and the plate marks itself stale.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <Preflight blockers={overdrawn.map((f) => f.message)} />
        {error ? <p role="alert" style={{ margin: 0 }}>{error}</p> : null}
        {notice ? <p className="mm-muted" style={{ margin: 0 }}>{notice}</p> : null}

        {bible.characters.length === 0 ? (
          <EmptyPlate title="No heroes to strike">Plot a hero in the Hero seat first.</EmptyPlate>
        ) : finished.length === 0 ? (
          <EmptyPlate title="Nothing finished yet">
            Mark a hero finished on their Sheet plate in the Hero seat, then strike their card here.
          </EmptyPlate>
        ) : (
          finished.map((ch) => {
            const entry = bible.entryById.get(ch.entry_id);
            const totals = computeComposer(bible.pool, bible.powers, bible.grantsFor(ch.id));
            const card = latestCardByCharacter.get(ch.id);
            const stale = Boolean(card?.rendered_character_updated_at && card.rendered_character_updated_at < ch.updated_at);
            const url = card ? jobs.urls[card.storage_path] : undefined;
            return (
              <section key={ch.id} className="mm-plate">
                <PlateLabel folio="Card">{entry?.title ?? "Hero"}{stale ? " · stale" : card ? " · struck" : " · unstruck"}</PlateLabel>
                <div className="mm-rowline" style={{ justifyContent: "space-between" }}>
                  <span>
                    <span className="mm-name" style={{ fontSize: "1.2rem" }}>{entry?.title}</span>{" "}
                    <span className="mm-nums mm-muted">{ch.alias} · spent {totals.spent} · remaining {totals.remaining} PTS</span>
                  </span>
                  <MeyButton type="button" disabled={!bible.canEdit || busyId === ch.id || totals.overdrawn} onClick={() => void render(ch.id)}>
                    {busyId === ch.id ? "Striking…" : card ? (stale ? "Re-strike card" : "Strike again") : "Strike card"}
                  </MeyButton>
                </div>
                {stale ? <p className="mm-muted">This hero changed after the plate was struck — re-strike to refresh the engraving.</p> : null}
                {url ? (
                  <p style={{ marginBottom: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="mm-card-img" src={url} alt={`Orbital card plate for ${entry?.title ?? "hero"}`} />
                  </p>
                ) : null}
              </section>
            );
          })
        )}
        {others.length ? (
          <p className="mm-muted" style={{ margin: 0 }}>
            Still on the bench: {others.map((c) => bible.entryById.get(c.entry_id)?.title).filter(Boolean).join(" · ")} — mark finished on their Sheet to bring them to the press.
          </p>
        ) : null}
      </Gate>
    </div>
  );
}

export function SwordIssuesPage() {
  const bible = useBible();
  const jobs = useJobs(bible.workspaceId);
  const [title, setTitle] = useState("");
  const [spine, setSpine] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const gaps = useMemo(() => {
    const out: string[] = [];
    for (const issue of bible.issues) {
      issue.spine.forEach((entryId, i) => {
        if (!bible.entryById.has(entryId)) out.push(`“${issue.title}” page ${i + 1} points at nothing.`);
      });
    }
    return out;
  }, [bible.issues, bible.entryById]);

  function toggleSpine(entryId: string) {
    setSpine((prev) => (prev.includes(entryId) ? prev.filter((x) => x !== entryId) : [...prev, entryId]));
  }

  async function createIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !title.trim() || !spine.length) return;
    const now = nowIso();
    await issuesStore.write({
      id: newId(), workspace_id: bible.workspaceId, title: title.trim(), spine,
      created_at: now, updated_at: now,
    });
    kickFlush();
    setTitle(""); setSpine([]);
    setNotice("Issue pulled together — strike its PDF below.");
  }

  async function renderPdf(issueId: string) {
    if (!bible.workspaceId) return;
    setBusyId(issueId); setError(null); setNotice(null);
    try {
      const out = await postJob({ kind: "issue_pdf", workspaceId: bible.workspaceId, issueId });
      setNotice("Issue PDF bound — opening it.");
      void jobs.reload();
      if (out.url) window.open(out.url, "_blank", "noopener");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The press could not bind that issue.");
    } finally {
      setBusyId(null);
    }
  }

  const characterEntries = bible.entries.filter((e) => e.kind === "character");

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Abyss · Sword — Issues" title="Pull an issue together">
        Title page first, then one plate per spine entry — in the order you pick them. Page count
        is the spine length plus the title; gaps block the press.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <Preflight blockers={gaps} />
        {error ? <p role="alert" style={{ margin: 0 }}>{error}</p> : null}
        {notice ? <p className="mm-muted" style={{ margin: 0 }}>{notice}</p> : null}

        <div className="mm-plate">
          <PlateLabel folio="Issues">Issues · {bible.issues.length}</PlateLabel>
          {bible.issues.length ? (
            <div style={{ display: "grid", gap: ".8rem" }}>
              {bible.issues.map((issue) => (
                <div key={issue.id} className="mm-rowline" style={{ justifyContent: "space-between", borderBottom: "1px solid var(--mey-line)", paddingBottom: ".55rem" }}>
                  <span>
                    <span className="mm-name">{issue.title}</span>{" "}
                    <span className="mm-nums mm-muted">· {issue.spine.length} plates + title · {issue.spine.map((id) => bible.entryById.get(id)?.title ?? "∅").join(" → ")}</span>
                  </span>
                  <MeyButton type="button" size="sm" disabled={!bible.canEdit || busyId === issue.id} onClick={() => void renderPdf(issue.id)}>
                    {busyId === issue.id ? "Binding…" : "Strike PDF"}
                  </MeyButton>
                </div>
              ))}
            </div>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No issues pulled together yet — the form below starts with your finished heroes.</p>
          )}
        </div>

        {bible.canEdit ? (
          <form onSubmit={createIssue} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio="Spine">Pull a new issue</PlateLabel>
            <TextField id="issue-title" label="Issue title" value={title} onChange={setTitle} placeholder="Starter Chart — Issue Nº 2" />
            <div>
              <p className="mm-muted" style={{ marginTop: 0 }}>Pick plates in order — the number is the page:</p>
              <div className="mm-chips">
                {characterEntries.map((e) => {
                  const idx = spine.indexOf(e.id);
                  return (
                    <MeyButton key={e.id} type="button" size="sm" variant={idx >= 0 ? "default" : "outline"} onClick={() => toggleSpine(e.id)}>
                      {idx >= 0 ? `${idx + 1}. ` : ""}{e.title}
                    </MeyButton>
                  );
                })}
              </div>
              {characterEntries.length === 0 ? <p className="mm-muted">No hero entries yet — plot heroes in the Hero seat first.</p> : null}
            </div>
            <div className="mm-actions">
              <MeyButton type="submit" disabled={!title.trim() || !spine.length}>Pull issue together</MeyButton>
              <span className="mm-nums mm-muted">{spine.length} PLATES + TITLE PAGE</span>
            </div>
          </form>
        ) : null}
      </Gate>
    </div>
  );
}

export function SwordExportsPage() {
  const bible = useBible();
  const jobs = useJobs(bible.workspaceId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function exportBible() {
    if (!bible.workspaceId) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      const out = await postJob({ kind: "bible_zip", workspaceId: bible.workspaceId });
      setNotice("Bible bundled — opening the download.");
      void jobs.reload();
      if (out.url) window.open(out.url, "_blank", "noopener");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The bundle could not be tied up.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Abyss · Sword — Exports" title="Take the whole chart with you">
        The bible bundle: every entry as its own Markdown plate, the timeline, powers with
        grants, places pinned, and a manifest with the counts worked out.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <StatColumns stats={[
          ["Entries", String(bible.entries.length)],
          ["Events", String(bible.events.length)],
          ["Relationships", String(bible.relationships.length)],
          ["Powers", String(bible.powers.length)],
        ]} />
        <div className="mm-plate">
          <PlateLabel folio="Bundle">Bible ZIP</PlateLabel>
          <div className="mm-actions">
            <MeyButton type="button" disabled={busy} onClick={() => void exportBible()}>
              {busy ? "Bundling…" : "Export the bible bundle"}
            </MeyButton>
            {error ? <p role="alert" style={{ margin: 0 }}>{error}</p> : null}
            {notice ? <p className="mm-muted" style={{ margin: 0 }}>{notice}</p> : null}
          </div>
          <p className="mm-muted">Viewers can tie up a bundle too — reading and exporting is their whole charter.</p>
        </div>
        <div className="mm-plate">
          <PlateLabel folio="Jobs">Recent press work</PlateLabel>
          {jobs.jobs.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".4rem" }}>
              {jobs.jobs.slice(0, 12).map((j) => {
                const url = j.result_path ? jobs.urls[j.result_path] : undefined;
                return (
                  <li key={j.id} className="mm-rowline">
                    <span className="mm-nums mm-muted">{new Date(j.created_at).toLocaleString("en-ZA", { hour12: false })}</span>
                    <span>{j.kind.replace("_", " ").toUpperCase()} · {j.status.toUpperCase()}</span>
                    {url ? <a className="mm-link" href={url}>Download</a> : null}
                    {j.error ? <span>{j.error}</span> : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No press work yet — struck cards, bound issues and bundles land here.</p>
          )}
        </div>
      </Gate>
    </div>
  );
}
