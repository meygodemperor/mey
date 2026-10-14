"use client";

import { useState } from "react";
import { MeyButton, MeyCard } from "@meygod/core";
import { getMeyBrowserClient } from "@meygod/auth/client";
import { formatStreamTitle, type StreamDetails } from "@/lib/stream-state";
import type { StreamStateRow } from "@/lib/stream-live";

const inputClass =
  "w-full border-2 border-[var(--color-line)] bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-[var(--color-accent)]";

function toDetails(row: StreamStateRow, patch: Partial<StreamDetails>): StreamDetails {
  return {
    topic: patch.topic ?? row.topic,
    project: patch.project ?? row.project,
    labor: row.labor,
    day: row.day,
    session: patch.session !== undefined ? patch.session : row.session,
    series: row.series,
    category: patch.category ?? row.category,
  };
}

/**
 * MeyStreamAdminForm — change the stream details on the fly. "Apply now"
 * writes the singleton row (stage overlays pick it up via Realtime and the Pi
 * applies the Twitch title via Helix — no restart). The override section
 * schedules a day the midnight rollover will prefer over Crucify canon.
 */
export function MeyStreamAdminForm({ initial }: { initial: StreamStateRow }) {
  const [topic, setTopic] = useState(initial.topic);
  const [project, setProject] = useState(initial.project);
  const [session, setSession] = useState(initial.session == null ? "" : String(initial.session));
  const [category, setCategory] = useState(initial.category);
  const [channel, setChannel] = useState(initial.twitch_channel);
  const [overrideDate, setOverrideDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const sessionValue = session.trim() === "" ? null : Number(session);
  const preview = toDetails(initial, { topic, project, session: sessionValue, category });

  async function applyNow() {
    setBusy(true);
    setNote(null);
    const { error } = await getMeyBrowserClient()
      .from("meystream_state")
      .update({ topic, project, session: sessionValue, category, twitch_channel: channel })
      .eq("id", 1);
    setBusy(false);
    setNote(error ? `Apply failed: ${error.message}` : "Live — stage and Twitch follow within seconds.");
  }

  async function saveOverride() {
    if (!overrideDate) {
      setNote("Pick a date for the override first.");
      return;
    }
    setBusy(true);
    setNote(null);
    const { error } = await getMeyBrowserClient()
      .from("meystream_overrides")
      .upsert({ stream_date: overrideDate, topic, project, session: sessionValue, category });
    setBusy(false);
    setNote(error ? `Override failed: ${error.message}` : `Override saved for ${overrideDate} — midnight takes it.`);
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <MeyCard brand="meygod" className="flex flex-col gap-3 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">On air now</p>
        <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-[0.2em]">
          Topic
          <input className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-[0.2em]">
          Project
          <input className={inputClass} value={project} onChange={(e) => setProject(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-[0.2em]">
            Session (blank = unnumbered)
            <input
              className={inputClass}
              inputMode="numeric"
              value={session}
              onChange={(e) => setSession(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-[0.2em]">
            Category
            <input className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)} />
          </label>
        </div>
        <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-[0.2em]">
          Twitch channel
          <input className={inputClass} value={channel} onChange={(e) => setChannel(e.target.value)} />
        </label>
        <p className="font-mono text-xs opacity-80" data-testid="canon-preview">
          {formatStreamTitle(preview)}
        </p>
        <div className="flex flex-wrap gap-3">
          <MeyButton brand="meygod" tone="primary" disabled={busy} onClick={applyNow}>
            Apply now
          </MeyButton>
        </div>
      </MeyCard>

      <MeyCard brand="meygod" className="flex flex-col gap-3 text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">
          Day override — midnight prefers this over canon
        </p>
        <label className="flex flex-col gap-1 font-mono text-[11px] uppercase tracking-[0.2em]">
          Date
          <input
            className={inputClass}
            type="date"
            value={overrideDate}
            onChange={(e) => setOverrideDate(e.target.value)}
          />
        </label>
        <MeyButton brand="meygod" disabled={busy} onClick={saveOverride}>
          Save override
        </MeyButton>
      </MeyCard>

      {note ? (
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]" data-testid="admin-note">
          {note}
        </p>
      ) : null}
    </div>
  );
}
