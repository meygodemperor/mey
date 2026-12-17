"use client";

/**
 * JournalPanel — the guest's offline-first journal. A new entry is
 * written to the outbox store FIRST (it shows immediately, marked
 * queued), then flushed to /api/journal; the server dedupes on
 * (profile, client_id), so writing offline and reconnecting lands
 * exactly one row.
 */
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import type { JournalRow } from "@/lib/board-types";
import { formatDateShort } from "@/lib/format";
import { enqueueJournal, journalStore, type JournalOp } from "@/lib/offline";

export default function JournalPanel({ entries }: { entries: JournalRow[] }) {
  const router = useRouter();
  const [queued, setQueued] = useState<JournalOp[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mood, setMood] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void journalStore.readAll().then((rows) => {
      if (alive) setQueued(rows);
    });
    return () => {
      alive = false;
    };
  }, []);

  const serverClientIds = new Set(entries.map((e) => e.client_id));
  const pending = queued.filter((q) => !serverClientIds.has(q.client_id));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNote(null);
    const op: JournalOp = {
      id: crypto.randomUUID(),
      client_id: crypto.randomUUID(),
      updated_at: new Date().toISOString(),
      title: title.trim() || "Untitled",
      body: body.trim(),
      mood: mood.trim(),
      entry_on: new Date().toISOString().slice(0, 10),
    };
    op.id = op.client_id;
    try {
      await enqueueJournal(op);
    } catch {
      setError("This device could not keep the entry. Nothing was sent.");
      return;
    }
    setQueued((prev) => [...prev.filter((q) => q.client_id !== op.client_id), op]);
    setTitle("");
    setBody("");
    setMood("");
    setSavedNote(
      navigator.onLine
        ? "Saved to this device and syncing to the house now."
        : "Saved on this device. It will sync to the house when signal returns.",
    );
    // Offline: never refresh — the RSC fetch would fail against no signal
    // and the queued entry above is already showing from the outbox.
    if (navigator.onLine) router.refresh();
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={onSubmit} className="grid gap-4 rounded border p-5" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
        <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          Write an entry
        </h3>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="jr-title">Title</MeyLabel>
          <MeyInput id="jr-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What loosened today?" />
        </div>
        <div className="grid gap-1.5">
          <MeyLabel htmlFor="jr-body">Entry</MeyLabel>
          <MeyTextarea id="jr-body" value={body} onChange={(e) => setBody(e.target.value)} rows={5} required placeholder="Plain words. Nobody performs here." />
        </div>
        <div className="grid gap-1.5 sm:max-w-xs">
          <MeyLabel htmlFor="jr-mood">Mood (one word)</MeyLabel>
          <MeyInput id="jr-mood" value={mood} onChange={(e) => setMood(e.target.value)} placeholder="quiet, raw, clear…" />
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>{error}</p>
        )}
        {savedNote && (
          <p role="status" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-success)" }}>{savedNote}</p>
        )}
        <MeyButton type="submit" size="lg" className="justify-self-start">
          Keep this entry
        </MeyButton>
      </form>

      <section className="grid gap-3">
        <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
          Your journal
        </h3>
        {pending.map((q) => (
          <article key={q.client_id} className="rounded border border-dashed p-4" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }}>
            <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              Queued on this device · {formatDateShort(q.entry_on)}
            </p>
            <h4 className="mt-1 mb-1" style={{ color: "var(--mey-text)" }}>{q.title}</h4>
            <p className="m-0 whitespace-pre-wrap text-sm" style={{ color: "var(--mey-text-muted)" }}>{q.body}</p>
          </article>
        ))}
        {entries.length === 0 && pending.length === 0 && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Nothing written yet. The first entry is usually the honest one.
          </p>
        )}
        {entries.map((entry) => (
          <article key={entry.id} className="rounded border p-4" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
            <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              {formatDateShort(entry.entry_on)}{entry.mood ? ` · ${entry.mood}` : ""}
            </p>
            <h4 className="mt-1 mb-1" style={{ color: "var(--mey-text)" }}>{entry.title}</h4>
            <p className="m-0 whitespace-pre-wrap text-sm" style={{ color: "var(--mey-text-muted)" }}>{entry.body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
