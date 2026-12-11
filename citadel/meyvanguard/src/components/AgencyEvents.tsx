"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import type { EventLine, WardLine } from "@/lib/board-types";

/**
 * AgencyEvents — ward meetings/events with persisted RSVPs, plus the
 * host form to post one. Counts derive from meyvanguard_event_rsvps.
 */
export function RsvpButton({ event, signedIn }: { event: EventLine; signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/agency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rsvp", eventId: event.id }),
      });
      if (!res.ok) throw new Error("failed");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const style = event.mine
    ? { border: "1px solid var(--dir-accent, #cc00ff)", color: "var(--dir-accent, #cc00ff)", background: "transparent" }
    : { background: "var(--dir-accent, #cc00ff)", color: "#ffffff", border: "1px solid transparent" };
  const label = failed ? "Try again" : event.mine ? "You're in ✓" : "RSVP";

  return (
    <span className="flex items-center gap-2">
      {signedIn ? (
        <button type="button" aria-pressed={event.mine} disabled={busy} onClick={() => void toggle()}
          className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60" style={style}>
          {label}
        </button>
      ) : (
        <Link href="/login?next=/agency" className="rounded-full px-4 py-1.5 text-xs font-semibold" style={style}>{label}</Link>
      )}
      <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>{event.rsvps} in</span>
    </span>
  );
}

export function EventForm({ wards, signedIn, defaultWardId }: { wards: WardLine[]; signedIn: boolean; defaultWardId?: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [wardId, setWardId] = useState(defaultWardId ?? wards[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      const res = await fetch("/api/agency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create-event", title: title.trim(), place: place.trim(), startsAt, wardId: wardId || undefined }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "The event didn't post.");
      setSent(true);
      setTitle("");
      setPlace("");
      setStartsAt("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The event didn't post.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MeyCard className="p-5 text-left sm:p-6" data-event-form>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Post a ward event</p>
      {sent && <p className="mt-2 text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">Posted — heroes can RSVP now.</p>}
      {signedIn ? (
        <form onSubmit={onSubmit} className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5 sm:col-span-2">
            <MeyLabel htmlFor="event-title">Event</MeyLabel>
            <MeyInput id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ward Vigil — Saturday mender session" required />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="event-place">Place</MeyLabel>
            <MeyInput id="event-place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Old Oak Hall" />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="event-when">When</MeyLabel>
            <MeyInput id="event-when" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
          </div>
          {wards.length > 1 && (
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="event-ward">Ward</MeyLabel>
              <MeySelect id="event-ward" value={wardId} onChange={(e) => setWardId(e.target.value)}>
                {wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </MeySelect>
            </div>
          )}
          {error && <p role="alert" className="text-sm font-medium sm:col-span-2" style={{ color: "var(--mey-danger)" }}>{error}</p>}
          <div className="sm:col-span-2">
            <MeyButton type="submit" size="sm" disabled={busy}>{busy ? "Posting…" : "Post the event"}</MeyButton>
          </div>
        </form>
      ) : (
        <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/agency" className="underline underline-offset-4">Take a seat</Link> to host a ward event.
        </p>
      )}
    </MeyCard>
  );
}

export default function AgencyEvents({ events, signedIn }: { events: EventLine[]; signedIn: boolean }) {
  return (
    <MeyCard className="p-5 text-left sm:p-6" data-agency-events>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Ward events · RSVP</p>
      {events.length === 0 ? (
        <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No vigils on the board. Post one below.</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {events.map((ev) => (
            <li key={ev.id} className="flex flex-wrap items-start justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--mey-line)" }}>
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }}>{ev.title}</p>
                <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {ev.wardName} · {new Date(ev.startsAt).toLocaleString("en-ZA")}{ev.place ? ` · ${ev.place}` : ""} · hosted by {ev.hostName}
                </p>
              </div>
              <RsvpButton event={ev} signedIn={signedIn} />
            </li>
          ))}
        </ul>
      )}
    </MeyCard>
  );
}
