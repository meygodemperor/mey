"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

/**
 * Build forms (client): create a world, publish a quest with
 * objectives into a world you own. Server rules live in the routes.
 */

const inputStyle = {
  background: "var(--mey-surface-muted)",
  border: "1px solid var(--mey-line)",
  color: "var(--mey-text)",
} as const;

const labelStyle = {
  color: "var(--mey-text-muted)",
} as const;

export function CreateWorldForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/worlds", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(fd.get("name") ?? ""),
          tagline: String(fd.get("tagline") ?? ""),
          description: String(fd.get("description") ?? ""),
          commons_query: String(fd.get("commons_query") ?? ""),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "world was not created");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "World was not created.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        World name
        <input name="name" required placeholder="e.g. Lantern Market" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Tagline
        <input name="tagline" placeholder="One line that sells the world" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Description
        <textarea name="description" rows={3} placeholder="Rules, tone, what heroes do here…" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Cover photo search (Wikimedia Commons)
        <input name="commons_query" placeholder="e.g. Cape Town night market" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      {error && (
        <p role="alert" className="text-sm" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <div>
        <MeyButton type="submit" size="sm" disabled={busy}>
          {busy ? "Building…" : "Build world"}
        </MeyButton>
      </div>
    </form>
  );
}

export function CreateQuestForm({
  myWorlds,
}: {
  myWorlds: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const objectives = String(fd.get("objectives") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const latRaw = String(fd.get("lat") ?? "").trim();
    const lngRaw = String(fd.get("lng") ?? "").trim();
    try {
      const res = await fetch("/api/quests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          world_id: String(fd.get("world_id") ?? ""),
          title: String(fd.get("title") ?? ""),
          brief: String(fd.get("brief") ?? ""),
          place: String(fd.get("place") ?? ""),
          lat: latRaw ? Number.parseFloat(latRaw) : null,
          lng: lngRaw ? Number.parseFloat(lngRaw) : null,
          reward_points: Number.parseInt(String(fd.get("reward") ?? "50"), 10),
          commons_query: String(fd.get("commons_query") ?? ""),
          objectives,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "quest was not published");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quest was not published.");
    } finally {
      setBusy(false);
    }
  }

  if (!myWorlds.length) {
    return (
      <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Build a world first — quests live inside worlds you own.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        World
        <select name="world_id" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} aria-label="World">
          {myWorlds.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Quest title
        <input name="title" required placeholder="e.g. Ring the harbour bells" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Brief
        <textarea name="brief" rows={3} placeholder="What must the hero actually do?" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
          Place (text)
          <input name="place" placeholder="V&A Waterfront" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
        </label>
        <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
          Reward (pts, minted on completion)
          <input name="reward" type="number" min={5} max={500} defaultValue={50} className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
        </label>
        <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
          Latitude (optional, for Places)
          <input name="lat" inputMode="decimal" placeholder="-33.9036" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
        </label>
        <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
          Longitude (optional)
          <input name="lng" inputMode="decimal" placeholder="18.4190" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
        </label>
      </div>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Objectives (one per line)
        <textarea name="objectives" rows={4} placeholder={"Reach the old gate\nLight the signal\nReport back"} className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={labelStyle}>
        Cover photo search (Commons)
        <input name="commons_query" placeholder="e.g. harbour bells" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      {error && (
        <p role="alert" className="text-sm" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <div>
        <MeyButton type="submit" size="sm" disabled={busy}>
          {busy ? "Publishing…" : "Publish quest + open its market"}
        </MeyButton>
      </div>
    </form>
  );
}
