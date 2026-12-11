"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeyTextarea } from "@meymatrix/ui";
import { signOut } from "@meymatrix/auth/client";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { DEMO_SEATS } from "@/lib/demo-seats";
import type { HeroRow } from "@/lib/types";

/** Seat settings: Hero Card edit/create, avatar upload, sign out. */
export default function SettingsForm({ hero, email }: { hero: HeroRow | null; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(hero?.display_name ?? "");
  const [titleLine, setTitleLine] = useState(hero?.title_line ?? "");
  const [location, setLocation] = useState(hero?.location ?? "");
  const [persona, setPersona] = useState(hero?.persona ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    let avatarUrl = hero?.avatar_url ?? "";
    if (avatarFile) {
      const client = getBrowserClient();
      const path = `avatars/${Date.now()}-${avatarFile.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const { error: upErr } = await client.storage.from("meyheroix-deeds").upload(path, avatarFile, { upsert: false });
      if (upErr) {
        setError(`Avatar upload failed: ${upErr.message}`);
        setBusy(false);
        return;
      }
      avatarUrl = client.storage.from("meyheroix-deeds").getPublicUrl(path).data.publicUrl;
    }
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        display_name: displayName,
        title_line: titleLine,
        location,
        persona,
        avatar_url: avatarUrl,
      }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const msg = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : "network failure";
      setError(msg ?? "Could not save — try again.");
      setBusy(false);
      return;
    }
    setBusy(false);
    setDone(hero ? "Hero Card updated." : "Hero Card created — welcome, hero.");
    router.refresh();
  }

  async function onSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-[18px] border-2 p-5"
        style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)", color: "var(--mey-text)", boxShadow: "var(--mey-shadow)" }}
      >
        <div>
          <h2 className="hx-headline m-0 text-2xl">{hero ? "Your Hero Card" : "Create your Hero Card"}</h2>
          <p className="mt-1 mb-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Signed in as <span className="font-mono">{email}</span>
            {hero ? <> · hero since your first deed-world login</> : null}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="set-name">Display name</MeyLabel>
          <MeyInput id="set-name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Mara Vales" />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="set-title">Title line</MeyLabel>
          <MeyInput id="set-title" value={titleLine} onChange={(e) => setTitleLine(e.target.value)} placeholder="Coastal Guardian of the Kalk Bay shoreline" />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="set-location">Location</MeyLabel>
          <MeyInput id="set-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kalk Bay, Cape Town" />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="set-persona">Persona — your résumé of character</MeyLabel>
          <MeyTextarea id="set-persona" value={persona} onChange={(e) => setPersona(e.target.value)} placeholder="Who are you when the deed needs doing?" />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="set-avatar">Avatar photo (optional)</MeyLabel>
          <input id="set-avatar" type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)} className="text-sm" style={{ color: "var(--mey-text-muted)" }} />
          <p className="m-0 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            No photo? Your burst-eye initials plate carries the card.
          </p>
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="m-0 text-sm font-bold" style={{ color: "var(--mey-accent2)" }}>
            {done}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <MeyButton type="submit" disabled={busy}>
            {busy ? "Saving…" : hero ? "Save Hero Card" : "Create Hero Card"}
          </MeyButton>
          {hero && (
            <MeyButton type="button" variant="outline" onClick={() => router.push(`/heroes/${hero.slug}`)}>
              View Hero Card
            </MeyButton>
          )}
        </div>
      </form>

      <section className="rounded-[18px] border-2 p-5" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)", color: "var(--mey-text)" }}>
        <h2 className="hx-headline m-0 text-xl">Demo seats</h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          MeyHeroix ships with two seeded hero accounts —{" "}
          {DEMO_SEATS.map((s) => s.email).join(" and ")} (password{" "}
          <span className="font-mono">heroix-hero-66</span>). Sign out here and in again as the
          other hero to support their deeds and watch impact mint live.
        </p>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--mey-text-muted)" }}>
          Offline-first: Support, Inspired and objective ticks queue in IndexedDB and sync on
          reconnect. The public comic (Discovery, Heartbeat, Hero Cards, Board) reads live from
          Supabase and streams over Realtime.
        </p>
        <MeyButton variant="destructive" onClick={() => void onSignOut()}>
          Sign out
        </MeyButton>
      </section>
    </div>
  );
}
