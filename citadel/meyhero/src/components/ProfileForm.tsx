"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { HERO_PATHS } from "@/lib/rank";
import type { HeroPath, ProfileRow } from "@/lib/types";

/** Sun-seat profile editor: your public office record. */
export default function ProfileForm({ hero }: { hero: ProfileRow }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [displayName, setDisplayName] = useState(hero.display_name);
  const [handle, setHandle] = useState(hero.handle);
  const [city, setCity] = useState(hero.city);
  const [path, setPath] = useState<HeroPath>(hero.path);
  const [bio, setBio] = useState(hero.bio);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName, handle, city, path, bio }),
    }).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) {
      const msg = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : "network failure";
      setError(msg ?? "Couldn't save — try again.");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="pf-name">Display name</MeyLabel>
          <MeyInput id="pf-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="pf-handle">Handle</MeyLabel>
          <MeyInput id="pf-handle" value={handle} onChange={(e) => setHandle(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="pf-city">City</MeyLabel>
          <MeyInput id="pf-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Lagos" />
        </div>
        <div className="flex flex-col gap-1.5">
          <MeyLabel htmlFor="pf-path">Path — the power you developed</MeyLabel>
          <MeySelect id="pf-path" value={path} onChange={(e) => setPath(e.target.value as HeroPath)}>
            {HERO_PATHS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </MeySelect>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="pf-bio">Bio</MeyLabel>
        <MeyTextarea id="pf-bio" rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What you protect, teach, feed or defend…" />
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      {saved && (
        <p className="m-0 text-sm" style={{ color: "var(--mey-warning)" }} role="status">
          Saved — your office record updated.
        </p>
      )}
      <div>
        <MeyButton type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </MeyButton>
      </div>
    </form>
  );
}
