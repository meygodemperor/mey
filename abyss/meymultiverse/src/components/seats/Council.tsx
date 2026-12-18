"use client";

/**
 * Council seat — your calendar (eras and months you name), the timeline
 * it orders, and the checker that only reports. Findings are drawn in
 * the engraver's vermilion here and nowhere else in the app.
 */
import { useCallback, useEffect, useState } from "react";
import { MeyButton } from "@meymatrix/ui";
import { useBible } from "@/lib/use-bible";
import { calendarSortKey, formatCalendarDate } from "@/lib/composer";
import { calendarStore, eventsStore, kickFlush, nowIso, newId } from "@/lib/stores";
import { createEntry } from "@/lib/write-helpers";
import { AreaField, NumberField, SelectField, TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader, StatColumns } from "@/components/Plate";
import type { CalendarConfig, FindingRow } from "@/lib/board-types";

function Gate({ ready, hasWs, children }: { ready: boolean; hasWs: boolean; children: React.ReactNode }) {
  if (!ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!hasWs) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — the calendar belongs to a workspace.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

/* ---------------- Calendar ---------------- */

export function CouncilCalendarPage() {
  const bible = useBible();
  const [config, setConfig] = useState<CalendarConfig>({ eras: [], today: { era: 0, month: 0, day: 1 } });
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setConfig(bible.calendar);
    setSaved(null);
  }, [bible.workspaceId, bible.calendarRow?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function patchEra(i: number, patch: Partial<{ name: string }>) {
    setConfig((c) => ({ ...c, eras: c.eras.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
  }
  function patchMonth(ei: number, mi: number, patch: Partial<{ name: string; days: number }>) {
    setConfig((c) => ({
      ...c,
      eras: c.eras.map((e, j) => (j === ei ? { ...e, months: e.months.map((m, k) => (k === mi ? { ...m, ...patch } : m)) } : e)),
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId) return;
    const eras = config.eras.filter((er) => er.name.trim());
    for (const er of eras) {
      if (!er.months.length) { setError(`Era “${er.name}” needs at least one month.`); return; }
    }
    setError(null);
    const next: CalendarConfig = { eras, today: config.today };
    // Clamp today into the defined calendar.
    const eraIdx = Math.min(next.today.era, Math.max(0, eras.length - 1));
    const monthIdx = eras[eraIdx] ? Math.min(next.today.month, Math.max(0, eras[eraIdx].months.length - 1)) : 0;
    next.today = { era: eraIdx, month: monthIdx, day: Math.max(1, next.today.day) };
    const now = nowIso();
    await calendarStore.write({
      id: bible.calendarRow?.id ?? newId(),
      workspace_id: bible.workspaceId,
      config: next,
      created_at: bible.calendarRow?.created_at ?? now,
      updated_at: now,
    });
    kickFlush();
    setSaved("Calendar filed — the timeline re-orders itself from these eras and months.");
  }

  const today = config.eras[config.today.era]?.months[config.today.month];

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Sky · Council — Calendar" title="Eras you name, months you count">
        No exported calendar here. The years are yours: name the eras, name the months, say how
        long each month runs.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <StatColumns stats={[
          ["Eras", String(bible.calendar.eras.length)],
          ["Months", String(bible.calendar.eras.reduce((n, e) => n + e.months.length, 0))],
          ["Today", formatCalendarDate(bible.calendar, bible.calendar.today.era, bible.calendar.today.month, bible.calendar.today.day)],
          ["Events dated", String(bible.events.length)],
        ]} />
        {bible.canEdit ? (
          <form onSubmit={save} style={{ display: "grid", gap: "1rem" }}>
            {config.eras.map((era, ei) => (
              <div key={ei} className="mm-plate" style={{ display: "grid", gap: ".8rem" }}>
                <PlateLabel folio={`Era ${["I", "II", "III", "IV", "V", "VI", "VII", "VIII"][ei] ?? ei + 1}`}>Era</PlateLabel>
                <div className="mm-form-grid cols-2" style={{ alignItems: "end" }}>
                  <TextField id={`era-name-${ei}`} label="Era name" value={era.name} onChange={(v) => patchEra(ei, { name: v })} />
                  <div className="mm-actions">
                    <MeyButton type="button" size="sm" variant="outline" onClick={() => setConfig((c) => ({ ...c, eras: c.eras.map((e, j) => (j === ei ? { ...e, months: [...e.months, { name: `Month ${e.months.length + 1}`, days: 30 }] } : e)) }))}>
                      Add month
                    </MeyButton>
                    <MeyButton type="button" size="sm" variant="ghost" onClick={() => setConfig((c) => ({ ...c, eras: c.eras.filter((_, j) => j !== ei) }))}>
                      Strike era
                    </MeyButton>
                  </div>
                </div>
                {era.months.map((m, mi) => (
                  <div key={mi} className="mm-form-grid cols-2" style={{ alignItems: "end" }}>
                    <TextField id={`month-name-${ei}-${mi}`} label={`Month ${mi + 1}`} value={m.name} onChange={(v) => patchMonth(ei, mi, { name: v })} />
                    <NumberField id={`month-days-${ei}-${mi}`} label="Days in month" value={m.days} onChange={(v) => patchMonth(ei, mi, { days: Math.max(1, Math.trunc(v) || 1) })} />
                  </div>
                ))}
              </div>
            ))}
            <div className="mm-actions">
              <MeyButton type="button" variant="outline" onClick={() => setConfig((c) => ({ ...c, eras: [...c.eras, { name: `Era ${c.eras.length + 1}`, months: [{ name: "First", days: 30 }] }] }))}>
                Add an era
              </MeyButton>
            </div>

            <div className="mm-plate">
              <PlateLabel folio="Today">Where today sits</PlateLabel>
              <div className="mm-form-grid cols-3">
                <SelectField id="today-era" label="Era" value={String(config.today.era)} onChange={(v) => setConfig((c) => ({ ...c, today: { ...c.today, era: Number(v), month: 0 } }))}>
                  {config.eras.map((e, i) => <option key={i} value={i}>{e.name || `Era ${i + 1}`}</option>)}
                </SelectField>
                <SelectField id="today-month" label="Month" value={String(config.today.month)} onChange={(v) => setConfig((c) => ({ ...c, today: { ...c.today, month: Number(v) } }))}>
                  {(config.eras[config.today.era]?.months ?? []).map((m, i) => <option key={i} value={i}>{m.name || `Month ${i + 1}`}</option>)}
                </SelectField>
                <NumberField id="today-day" label="Day" value={config.today.day} onChange={(v) => setConfig((c) => ({ ...c, today: { ...c.today, day: Math.max(1, Math.trunc(v) || 1) } }))} />
              </div>
              {today ? <p className="mm-muted" style={{ marginBottom: 0 }}>Today reads: {formatCalendarDate(config, config.today.era, config.today.month, config.today.day)}.</p> : null}
            </div>

            {error ? <p role="alert" style={{ margin: 0 }}>{error}</p> : null}
            {saved ? <p className="mm-muted" style={{ margin: 0 }}>{saved}</p> : null}
            <div className="mm-actions"><MeyButton type="submit">File the calendar</MeyButton></div>
          </form>
        ) : (
          <p className="mm-muted">Viewers read the calendar. Editors and owners define it.</p>
        )}
      </Gate>
    </div>
  );
}

/* ---------------- Timeline ---------------- */

export function CouncilTimelinePage() {
  const bible = useBible();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [era, setEra] = useState(0);
  const [month, setMonth] = useState(0);
  const [day, setDay] = useState(1);
  const [actor, setActor] = useState("");
  const [place, setPlace] = useState("");
  const [depends, setDepends] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const sorted = [...bible.events].sort((a, b) =>
    calendarSortKey(bible.calendar, a.era_index, a.month_index, a.day) -
    calendarSortKey(bible.calendar, b.era_index, b.month_index, b.day));
  const eras = bible.calendar.eras;
  const months = eras[Math.min(era, Math.max(0, eras.length - 1))]?.months ?? [];

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !title.trim()) return;
    const entry = await createEntry({ workspaceId: bible.workspaceId, kind: "event", title: title.trim(), body: body.trim(), status: "recorded" });
    const now = nowIso();
    await eventsStore.write({
      id: newId(), workspace_id: bible.workspaceId, entry_id: entry.id,
      era_index: era, month_index: month, day,
      actor_entry_id: actor || null, place_entry_id: place || null,
      depends_on_event_id: depends || null,
      created_at: now, updated_at: now,
    });
    kickFlush();
    setTitle(""); setBody(""); setActor(""); setPlace(""); setDepends("");
    setNotice("Dated and filed — the timeline below re-orders from the calendar.");
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Sky · Council — Timeline" title="Order derived, never typed">
        Events sort themselves by your calendar. Change an era length and the order follows —
        no sequence numbers anywhere.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate">
          <PlateLabel folio="Timeline">Dated events · {sorted.length}</PlateLabel>
          {sorted.length ? (
            <ol style={{ margin: 0, paddingLeft: "1.2rem", display: "grid", gap: ".55rem" }}>
              {sorted.map((ev) => {
                const entry = bible.entryById.get(ev.entry_id);
                const depEntry = ev.depends_on_event_id
                  ? bible.entryById.get(savedEventEntry(bible, ev.depends_on_event_id))
                  : null;
                return (
                  <li key={ev.id}>
                    <span className="mm-nums" style={{ color: "var(--mey-accent2)" }}>
                      {formatCalendarDate(bible.calendar, ev.era_index, ev.month_index, ev.day).toUpperCase()}
                    </span>{" "}
                    — <span className="mm-name">{entry?.title ?? "A missing event title"}</span>
                    <span className="mm-muted">
                      {ev.actor_entry_id ? ` · acted by ${bible.entryById.get(ev.actor_entry_id)?.title ?? "?"}` : ""}
                      {ev.place_entry_id ? ` · at ${bible.entryById.get(ev.place_entry_id)?.title ?? "?"}` : ""}
                      {depEntry?.title ? ` · after “${depEntry.title}”` : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>Nothing dated yet. The form below files the first event on your calendar.</p>
          )}
        </div>

        {bible.canEdit ? (
          eras.length ? (
            <form onSubmit={createEvent} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
              <PlateLabel folio="Date">File a dated event</PlateLabel>
              <div className="mm-form-grid cols-2">
                <TextField id="ev-title" label="Event title" value={title} onChange={setTitle} />
                <SelectField id="ev-actor" label="Acted by (hero)" value={actor} onChange={setActor}>
                  <option value="">Nobody in particular</option>
                  {bible.characters.map((c) => (
                    <option key={c.id} value={c.entry_id}>{bible.entryById.get(c.entry_id)?.title}</option>
                  ))}
                </SelectField>
                <SelectField id="ev-place" label="At place" value={place} onChange={setPlace}>
                  <option value="">Nowhere pinned</option>
                  {bible.entries.filter((en) => en.kind === "place").map((en) => (
                    <option key={en.id} value={en.id}>{en.title}</option>
                  ))}
                </SelectField>
                <SelectField id="ev-depends" label="Depends on (earlier event)" value={depends} onChange={setDepends}>
                  <option value="">Nothing</option>
                  {bible.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>{bible.entryById.get(ev.entry_id)?.title}</option>
                  ))}
                </SelectField>
                <SelectField id="ev-era" label="Era" value={String(era)} onChange={(v) => { setEra(Number(v)); setMonth(0); }}>
                  {eras.map((er, i) => <option key={i} value={i}>{er.name}</option>)}
                </SelectField>
                <SelectField id="ev-month" label="Month" value={String(month)} onChange={(v) => setMonth(Number(v))}>
                  {months.map((m, i) => <option key={i} value={i}>{m.name}</option>)}
                </SelectField>
                <NumberField id="ev-day" label="Day" value={day} onChange={(v) => setDay(Math.max(1, Math.trunc(v) || 1))} />
              </div>
              <AreaField id="ev-body" label="What happened" value={body} onChange={setBody} rows={3} />
              {notice ? <p className="mm-muted" style={{ margin: 0 }}>{notice}</p> : null}
              <div className="mm-actions"><MeyButton type="submit" disabled={!title.trim()}>Date the event</MeyButton></div>
            </form>
          ) : (
            <EmptyPlate title="Define the calendar first">
              The Timeline plate in <a className="mm-link" href="/council/calendar">Calendar</a> names your eras and months — events date themselves against it.
            </EmptyPlate>
          )
        ) : null}
      </Gate>
    </div>
  );
}

function savedEventEntry(bible: ReturnType<typeof useBible>, eventId: string): string {
  return bible.events.find((e) => e.id === eventId)?.entry_id ?? "";
}

/* ---------------- Checker ---------------- */

const RULE_NAMES: Record<string, string> = {
  C1: "Overdrawn composer",
  C2: "Dead but active",
  C3: "Event before its prerequisite",
  C4: "Duplicate names",
  C5: "Orphan relationship",
  C6: "Double-booked",
  C7: "Empty bible fields",
  C8: "Issue spine gaps",
};

export function CouncilCheckerPage() {
  const bible = useBible();
  const [findings, setFindings] = useState<FindingRow[] | null>(null);
  const [runAt, setRunAt] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!bible.workspaceId) return;
    const res = await fetch(`/api/council/check?workspaceId=${encodeURIComponent(bible.workspaceId)}`, { credentials: "same-origin" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Could not read findings."); return; }
    setFindings(data.findings ?? []);
    setRunAt(data.runAt ?? null);
    setStale(Boolean(data.stale));
  }, [bible.workspaceId]);

  useEffect(() => { void load(); }, [load]);

  async function run() {
    if (!bible.workspaceId) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/council/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: bible.workspaceId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "The checker could not run.");
      setFindings(data.findings ?? []);
      setRunAt(data.runAt ?? null);
      setStale(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The checker could not run.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Sky · Council — Checker" title="It reports. You decide.">
        The checker reads your own bible and lists what contradicts itself — overdrawn heroes,
        the dead appearing later, duplicate names, events out of order. It fixes nothing and
        invents nothing. Fix the bible, run it again, watch the list empty.
      </SeatHeader>
      <Gate ready={bible.ready} hasWs={!!bible.workspaceId}>
        <div className="mm-plate">
          <PlateLabel folio="Scan">Consistency scan</PlateLabel>
          <div className="mm-actions">
            <MeyButton type="button" disabled={busy || !bible.canEdit} onClick={() => void run()}>
              {busy ? "Scanning…" : "Run the checker"}
            </MeyButton>
            <span className="mm-nums mm-muted">
              {runAt ? `LAST RUN ${new Date(runAt).toLocaleString("en-ZA", { hour12: false })}` : "NEVER RUN"}
              {stale ? " · STALE — bible changed since" : ""}
            </span>
          </div>
          {!bible.canEdit ? <p className="mm-muted">Viewers read findings; editors and owners run the scan.</p> : null}
          {error ? <p role="alert">{error}</p> : null}
        </div>

        {findings === null ? (
          <p className="mm-muted">Reading the last scan…</p>
        ) : findings.length ? (
          <div style={{ display: "grid", gap: ".7rem" }} aria-label="Checker findings">
            {findings.map((f) => (
              <div key={f.id} className="mm-finding">
                <p className="mm-finding-rule">{f.rule} · {RULE_NAMES[f.rule] ?? "Finding"}</p>
                <p>{f.message}</p>
              </div>
            ))}
            <p className="mm-muted" style={{ margin: 0 }}>
              These are reports, not repairs. Edit the named rows in the Hero, Syndicate, Haven or
              Council plates, then run the checker again.
            </p>
          </div>
        ) : runAt ? (
          <div className="mm-plate">
            <PlateLabel folio="Clean">No findings</PlateLabel>
            <p style={{ margin: 0 }}>The bible agrees with itself — every hero within pool, every date in order, every name unique. A clean chart.</p>
          </div>
        ) : (
          <div className="mm-plate">
            <PlateLabel folio="Never run">No scan yet</PlateLabel>
            <p style={{ margin: 0 }}>Run the checker to read your bible against itself.</p>
          </div>
        )}
      </Gate>
    </div>
  );
}
