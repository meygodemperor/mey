"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

/** Small client actions for the Call seat: sign/accept/release, muster/join crews. */

async function postJson(path: string, body: Record<string, unknown>): Promise<string | null> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  return res.ok ? null : json.error ?? "request failed";
}

export function SignHeroButton({ heroId, heroName }: { heroId: string; heroName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <MeyButton
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const err = await postJson("/api/signings", { hero_id: heroId, action: "sign", note: `Signed by the agency.` });
          setBusy(false);
          if (err) setError(err);
          else router.refresh();
        }}
      >
        Sign {heroName}
      </MeyButton>
      {error && (
        <span role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </span>
      )}
    </span>
  );
}

export function SigningRespondButtons({
  agencyId,
  actionLabel,
  action,
  variant,
}: {
  agencyId: string;
  actionLabel: string;
  action: "accept" | "release";
  variant?: "default" | "secondary" | "outline";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <MeyButton
        size="sm"
        variant={variant ?? "secondary"}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const err = await postJson("/api/signings", { agency_id: agencyId, action });
          setBusy(false);
          if (err) setError(err);
          else router.refresh();
        }}
      >
        {actionLabel}
      </MeyButton>
      {error && (
        <span role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </span>
      )}
    </span>
  );
}

export function JoinCrewButton({ crewId }: { crewId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <MeyButton
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const err = await postJson(`/api/crews/${crewId}/join`, {});
          setBusy(false);
          if (err) setError(err);
          else router.refresh();
        }}
      >
        Join crew
      </MeyButton>
      {error && (
        <span role="alert" className="text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </span>
      )}
    </span>
  );
}

export function CreateCrewForm({
  quests,
}: {
  quests: Array<{ id: string; title: string }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const err = await postJson("/api/crews", {
      name: String(fd.get("name") ?? ""),
      quest_id: String(fd.get("quest_id") ?? "") || null,
      motto: String(fd.get("motto") ?? ""),
    });
    setBusy(false);
    if (err) setError(err);
    else router.refresh();
  }

  const inputStyle = {
    background: "var(--mey-surface-muted)",
    border: "1px solid var(--mey-line)",
    color: "var(--mey-text)",
  } as const;

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        Crew name
        <input name="name" required placeholder="e.g. Night Lanterns" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        Muster for quest (optional)
        <select name="quest_id" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} aria-label="Quest">
          <option value="">No quest yet</option>
          {quests.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 font-mono text-[0.62rem] tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
        Motto
        <input name="motto" placeholder="What this crew runs on" className="rounded px-2.5 py-2 text-sm normal-case tracking-normal" style={inputStyle} />
      </label>
      {error && (
        <p role="alert" className="text-sm" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
      <div>
        <MeyButton type="submit" size="sm" disabled={busy}>
          {busy ? "Musting…" : "Muster crew"}
        </MeyButton>
      </div>
    </form>
  );
}
