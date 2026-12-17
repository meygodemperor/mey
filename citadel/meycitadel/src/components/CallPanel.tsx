"use client";

/**
 * CallPanel — house announcements. The board is readable by every
 * member; posting is the keeper's (enforced server-side).
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import type { AnnouncementView } from "@/lib/board-types";
import { formatDateShort } from "@/lib/format";

export default function CallPanel({
  announcements,
  isKeeper,
  sanctuaryId,
}: {
  announcements: AnnouncementView[];
  isKeeper: boolean;
  sanctuaryId: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sanctuary_id: sanctuaryId, title, body, pinned }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) setError(json.error ?? "request failed");
    else {
      setTitle("");
      setBody("");
      setPinned(false);
      router.refresh();
    }
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        {announcements.length === 0 && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            The board is quiet. The keeper posts here when the house speaks.
          </p>
        )}
        {announcements.map((a) => (
          <article
            key={a.id}
            className="rounded border p-4"
            style={{
              background: a.pinned ? "color-mix(in srgb, var(--mey-accent) 10%, var(--mey-surface))" : "var(--mey-surface)",
              borderColor: "var(--mey-line)",
            }}
          >
            <p className="m-0 font-mono text-[0.68rem] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--mey-accent2)" }}>
              {a.pinned ? "Pinned · " : ""}
              {formatDateShort(a.created_at)}
              {a.author ? ` · ${a.author.display_name}` : ""}
            </p>
            <h3 className="mt-1 mb-1 text-base" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
              {a.title}
            </h3>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{a.body}</p>
          </article>
        ))}
      </section>

      {isKeeper && (
        <form onSubmit={onSubmit} className="grid gap-4 rounded border p-5" style={{ background: "var(--mey-surface)", borderColor: "var(--mey-line)" }}>
          <h3 className="m-0 text-lg font-semibold" style={{ color: "var(--mey-text)", fontFamily: "var(--mey-font-heading)" }}>
            Post to the house
          </h3>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="an-title">Title</MeyLabel>
            <MeyInput id="an-title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Short and plain" />
          </div>
          <div className="grid gap-1.5">
            <MeyLabel htmlFor="an-body">Announcement</MeyLabel>
            <MeyTextarea id="an-body" value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder="What the house needs to know." />
          </div>
          <label className="flex items-center gap-2 text-sm" style={{ color: "var(--mey-text)" }}>
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Pin to the top of the board
          </label>
          {error && (
            <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>{error}</p>
          )}
          <MeyButton type="submit" size="lg" disabled={busy} className="justify-self-start">
            {busy ? "Posting…" : "Post announcement"}
          </MeyButton>
        </form>
      )}
    </div>
  );
}
