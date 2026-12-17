"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { enqueueLogDeed, newOpId, sendLogDeed, type LogDeedOp } from "@/lib/offline";
import { HP_MAX, HP_MIN, HP_STEP, mintedPoints } from "@/lib/rank";
import type { HeroPath } from "@/lib/types";

/**
 * Log a deed (sun seat): title + proof + proposed points. The deed lands
 * pending; neighbours' attestations at quorum verify it and mint points
 * server-side. Offline-first: the op queues in IndexedDB and flushes on
 * reconnect (idempotent client_op_id server-side).
 */
export default function LogDeedForm({ myPath }: { myPath: HeroPath }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [place, setPlace] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [hp, setHp] = useState(45);
  const [keyword, setKeyword] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const tags = tagsText
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
  const mintPreview = mintedPoints(myPath, tags, hp);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNote(null);
    let photoUrl: string | null = null;
    let photoSource: "commons" | "upload" = "commons";
    if (file) {
      const client = getBrowserClient();
      const path = `deeds/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const { error: upErr } = await client.storage.from("meyhero-deeds").upload(path, file, { upsert: false });
      if (upErr) {
        setError(`Proof upload failed: ${upErr.message}`);
        setBusy(false);
        return;
      }
      const { data } = client.storage.from("meyhero-deeds").getPublicUrl(path);
      photoUrl = data.publicUrl;
      photoSource = "upload";
    }
    const op: LogDeedOp = {
      id: newOpId(),
      updated_at: new Date().toISOString(),
      title: title.trim(),
      body: body.trim(),
      place: place.trim(),
      tags,
      hp,
      photo_url: photoUrl,
      photo_credit: photoUrl ? "Hero-uploaded proof" : "",
      photo_source: photoSource,
      commons_query: photoUrl ? "" : keyword.trim() || title.trim(),
    };
    await enqueueLogDeed(op);
    const ok = await sendLogDeed(op);
    setBusy(false);
    if (!ok) {
      setNote("You're offline — this deed is queued and will post itself back online. It counts when it lands.");
      setOpen(false);
      setTitle("");
      setBody("");
      setPlace("");
      setTagsText("");
      setKeyword("");
      setFile(null);
      return;
    }
    setOpen(false);
    setTitle("");
    setBody("");
    setPlace("");
    setTagsText("");
    setKeyword("");
    setFile(null);
    router.refresh();
  }

  if (!open) {
    return (
      <div className="flex flex-col items-start gap-2">
        <MeyButton onClick={() => setOpen(true)} data-testid="open-log-deed">
          Log a deed
        </MeyButton>
        {note && (
          <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }} role="status">
            {note}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-[18px] border-2 p-5"
      style={{
        borderColor: "var(--mey-line-strong)",
        background: "var(--mey-surface)",
        color: "var(--mey-text)",
        boxShadow: "var(--mey-shadow)",
      }}
    >
      <h2 className="m-0 text-2xl font-bold">Log a deed</h2>
      <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Powers are made, not born — log what you actually did. Neighbours attest; at quorum it
        verifies and mints. Manual claims never rank.
      </p>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="deed-title">What did you do?</MeyLabel>
        <MeyInput
          id="deed-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Planted 12 mangroves at the Lekki shoreline"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="deed-body">The story — proof in words</MeyLabel>
        <MeyTextarea
          id="deed-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Who, where, how many, what changed…"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="deed-place">Place (city)</MeyLabel>
          <MeyInput id="deed-place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Lekki" />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="deed-tags">Tags (comma-separated)</MeyLabel>
          <MeyInput
            id="deed-tags"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Climate, Trees"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="deed-hp">
          Proposed Hero Points: {hp}
          {mintPreview !== hp ? ` → mints ${mintPreview} on your ${myPath} path (+10%)` : ""}
        </MeyLabel>
        <input
          id="deed-hp"
          type="range"
          min={HP_MIN}
          max={HP_MAX}
          step={HP_STEP}
          value={hp}
          onChange={(e) => setHp(Number(e.target.value))}
          className="w-full"
          style={{ accentColor: "var(--mey-accent)" }}
        />
        <p className="m-0 text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {HP_MIN}–{HP_MAX} HP. Points mint only at quorum — neighbours are the auditors.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="deed-keyword">Proof photo keyword</MeyLabel>
          <MeyInput
            id="deed-keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="mangrove planting seedlings"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="deed-photo">…or upload proof</MeyLabel>
          <input
            id="deed-photo"
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm"
            style={{ color: "var(--mey-text-muted)" }}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      {note && (
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }} role="status">
          {note}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <MeyButton type="submit" disabled={busy}>
          {busy ? "Logging…" : `Log deed · ${hp} HP proposed`}
        </MeyButton>
        <MeyButton type="button" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
          Not yet
        </MeyButton>
      </div>
    </form>
  );
}
