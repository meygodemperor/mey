"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { DEED_CATEGORIES } from "@/lib/types";
import { LOGGED_DEED_POINTS } from "@/lib/impact";

/**
 * Log a deed: title + story + either a Commons photo keyword (resolved
 * live at read time) or an uploaded photo in the meyheroix-deeds bucket.
 * Logging mints impact server-side via POST /api/deeds.
 */
export default function LogDeedForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const [category, setCategory] = useState<string>(DEED_CATEGORIES[2]);
  const [keyword, setKeyword] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    let photoUrl = "";
    if (file) {
      const client = getBrowserClient();
      const path = `deeds/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const { error: upErr } = await client.storage.from("meyheroix-deeds").upload(path, file, { upsert: false });
      if (upErr) {
        setError(`Photo upload failed: ${upErr.message}`);
        setBusy(false);
        return;
      }
      const { data } = client.storage.from("meyheroix-deeds").getPublicUrl(path);
      photoUrl = data.publicUrl;
    }
    const res = await fetch("/api/deeds", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        story,
        category,
        commons_query: photoUrl ? "" : keyword,
        photo_url: photoUrl,
      }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const msg = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : "network failure";
      setError(msg ?? "Could not log that deed — try again.");
      setBusy(false);
      return;
    }
    setBusy(false);
    setOpen(false);
    setTitle("");
    setStory("");
    setKeyword("");
    setFile(null);
    router.refresh();
  }

  if (!open) {
    return (
      <MeyButton onClick={() => setOpen(true)} data-testid="open-log-deed">
        Log a deed · +{LOGGED_DEED_POINTS} impact
      </MeyButton>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-[18px] border-2 p-5"
      style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)", color: "var(--mey-text)", boxShadow: "var(--mey-shadow)" }}
    >
      <h2 className="hx-headline m-0 text-2xl">Log a deed</h2>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="deed-title">What did you do?</MeyLabel>
        <MeyInput id="deed-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Cleared the storm drain on our street" />
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="deed-story">The story</MeyLabel>
        <MeyTextarea id="deed-story" required value={story} onChange={(e) => setStory(e.target.value)} placeholder="Who, where, how many, what changed…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="deed-category">Category</MeyLabel>
          <select
            id="deed-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-[999px] border-2 px-4 py-2 text-sm"
            style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)", color: "var(--mey-text)" }}
          >
            {DEED_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="deed-keyword">Commons photo keyword</MeyLabel>
          <MeyInput id="deed-keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="beach cleanup volunteers" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="deed-photo">…or upload your own photo</MeyLabel>
        <input
          id="deed-photo"
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-sm"
          style={{ color: "var(--mey-text-muted)" }}
        />
        <p className="m-0 text-xs" style={{ color: "var(--mey-text-muted)" }}>
          One photo source is enough — a Commons keyword finds a real photo by topic; an upload uses your file.
        </p>
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <MeyButton type="submit" disabled={busy}>
          {busy ? "Logging…" : `Log deed · +${LOGGED_DEED_POINTS} impact`}
        </MeyButton>
        <MeyButton type="button" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
          Not yet
        </MeyButton>
      </div>
    </form>
  );
}
