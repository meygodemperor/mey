"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { CORPS } from "@/lib/rank";
import type { PoolHero, SquadLine, WardLine } from "@/lib/board-types";

/**
 * CallBoard — the squad board: directory cards with derived open
 * slots, persisted join/leave via /api/squads, squad detail links.
 * CreateSquadForm stands a squad up (creator captain + auto-join);
 * SquadPool is the raise-hand pool from hero rows.
 */

export function SquadUpButton({ squad, signedIn }: { squad: SquadLine; signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [captainNote, setCaptainNote] = useState(false);

  async function toggle() {
    setBusy(true);
    setFailed(false);
    setCaptainNote(false);
    try {
      const res = await fetch("/api/squads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ squadId: squad.id }),
      });
      const json = (await res.json().catch(() => null)) as { captain?: boolean; error?: string } | null;
      if (res.status === 409 && json?.captain) {
        setCaptainNote(true);
        return;
      }
      if (!res.ok) throw new Error(json?.error ?? "failed");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const full = squad.openSlots <= 0 && !squad.mine;
  const style = squad.mine
    ? { border: "1px solid var(--dir-accent, #22e06a)", color: "var(--dir-accent, #22e06a)", background: "transparent" }
    : { background: "var(--dir-accent, #22e06a)", color: "#ffffff", border: "1px solid transparent" };
  const label = failed ? "Try again" : squad.mine ? "Hand raised ✓" : full ? "Squad full" : "Squad up";

  return (
    <span className="mt-3 flex flex-wrap items-center gap-2">
      {!signedIn ? (
        <Link href="/login?next=/call" className="rounded-full px-4 py-1.5 text-xs font-semibold" style={style}>
          {label}
        </Link>
      ) : (
        <button type="button" aria-pressed={squad.mine} disabled={busy || (full && !squad.mine)}
          aria-label={squad.mine ? `Leave ${squad.leaderName}'s Squad` : `Squad up with ${squad.leaderName}`}
          onClick={() => void toggle()}
          className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60" style={style}>
          {label}
        </button>
      )}
      <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
        {squad.members}/{squad.targetSize} in · {squad.openSlots} open
      </span>
      <Link href={`/call/${squad.id}`} className="text-xs underline underline-offset-4" style={{ color: "var(--mey-text-muted)" }}>
        Thread →
      </Link>
      {captainNote && (
        <span className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
          You&apos;re the captain —{" "}
          <Link href={`/call/${squad.id}`} className="underline underline-offset-4">transfer or archive</Link> on the Squad page.
        </span>
      )}
    </span>
  );
}

export function CreateSquadForm({ wards, signedIn }: { wards?: WardLine[]; signedIn: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [lookingFor, setLookingFor] = useState("");
  const [wardId, setWardId] = useState(wards?.[0]?.id ?? "");
  const [corps, setCorps] = useState<string>(CORPS[0]);
  const [targetSize, setTargetSize] = useState(6);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/squads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name: name.trim(), purpose: purpose.trim(), lookingFor: lookingFor.trim(), wardId: wardId || undefined, corps, targetSize }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string; id?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? "The Squad didn't stand up.");
      setCreatedId(json?.id ?? null);
      setName(""); setPurpose(""); setLookingFor("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The Squad didn't stand up.");
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  const inputCls = "grid gap-1.5";

  return (
    <MeyCard className="p-5 text-left sm:p-6" data-create-squad>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Stand a Squad</p>
      <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        You&apos;re captain, auto-joined. Target size sets the open slots.
      </p>
      {createdId ? (
        <p className="mt-3 text-sm font-medium" style={{ color: "var(--dir-accent)" }} role="status">
          Stood up.{" "}
          <Link href={`/call/${createdId}`} className="underline underline-offset-4">Open its thread →</Link>
        </p>
      ) : signedIn ? (
        <form onSubmit={onSubmit} className="mt-4 grid gap-4">
          <div className={inputCls}>
            <MeyLabel htmlFor="squad-name">Squad name</MeyLabel>
            <MeyInput id="squad-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Stormwater crew — rainy season" required />
          </div>
          <div className={inputCls}>
            <MeyLabel htmlFor="squad-purpose">Purpose</MeyLabel>
            <MeyTextarea id="squad-purpose" rows={2} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="What this Squad does in the ward…" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={inputCls}>
              <MeyLabel htmlFor="squad-looking">Looking for</MeyLabel>
              <MeyInput id="squad-looking" value={lookingFor} onChange={(e) => setLookingFor(e.target.value)} placeholder="Two more hands, weeknights" />
            </div>
            {wards && wards.length > 0 && (
              <div className={inputCls}>
                <MeyLabel htmlFor="squad-ward">Ward</MeyLabel>
                <MeySelect id="squad-ward" value={wardId} onChange={(e) => setWardId(e.target.value)}>
                  {wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </MeySelect>
              </div>
            )}
            <div className={inputCls}>
              <MeyLabel htmlFor="squad-corps">Corps</MeyLabel>
              <MeySelect id="squad-corps" value={corps} onChange={(e) => setCorps(e.target.value)}>
                {CORPS.map((c) => <option key={c} value={c}>{c}</option>)}
              </MeySelect>
            </div>
          </div>
          <div className={`${inputCls} sm:max-w-[10rem]`}>
            <MeyLabel htmlFor="squad-target">Target size</MeyLabel>
            <MeyInput id="squad-target" type="number" min={1} max={99} value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value) || 6)} />
          </div>
          {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}
          <div>
            <MeyButton type="submit" size="lg" disabled={busy}>{busy ? "Standing up…" : "Stand the Squad"}</MeyButton>
          </div>
        </form>
      ) : (
        <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <Link href="/login?next=/call" className="underline underline-offset-4">Take a seat</Link> to stand a Squad.
        </p>
      )}
    </MeyCard>
  );
}

export function SquadPool({ pool }: { pool: PoolHero[] }) {
  if (pool.length === 0) return null;
  return (
    <MeyCard className="p-5 text-left sm:p-6" data-squad-pool>
      <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
        Raise-hand pool · heroes looking for a Squad
      </p>
      <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
        Matched by ward and corps — open a Hero Card and squad up.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {pool.map((h) => (
          <li key={h.id} className="flex items-start gap-3 border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
            <span className="flex h-10 w-9 shrink-0 flex-col items-center justify-center rounded-md" style={{ border: "1px solid var(--dir-accent, #22e06a)" }} aria-label={`Rank ${h.rank}`}>
              <span className="text-base leading-none font-bold" style={{ color: "var(--dir-accent, #22e06a)" }}>{h.rank}</span>
            </span>
            <span className="min-w-0 text-sm">
              <Link href={`/hero/${h.slug}`} className="font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>{h.name}</Link>{" "}
              <span style={{ color: "var(--mey-text-muted)" }}>{h.handle} · {h.wardName}{h.corps ? ` · ${h.corps}` : ""}</span>
              <span className="block" style={{ color: "var(--mey-text-muted)" }}>Looking for: {h.lookingFor || "Any Squad"}</span>
            </span>
          </li>
        ))}
      </ul>
    </MeyCard>
  );
}

export default function CallBoard({ squads, signedIn }: { squads: SquadLine[]; signedIn: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2" data-call-board>
      {squads.map((s) => (
        <MeyCard key={s.id} className="flex gap-4 p-5 text-left">
          <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-lg"
            style={{ border: "1px solid var(--dir-accent, #22e06a)" }} aria-label={`Rank ${s.leaderRank}`}>
            <span className="text-xl leading-none font-bold" style={{ color: "var(--dir-accent, #22e06a)" }}>{s.leaderRank}</span>
            <span className="mt-1 font-mono text-[8px] tracking-[0.2em]" style={{ color: "var(--mey-text-muted)" }}>RANK</span>
          </div>
          <div className="min-w-0">
            <p className="font-semibold" style={{ color: "var(--mey-text)" }}>
              {s.leaderName}{" "}
              <span className="font-mono text-[11px] font-normal" style={{ color: "var(--mey-text-muted)" }}>
                {s.leaderHandle} · {s.wardName || s.leaderTown}{s.corps ? ` · ${s.corps}` : ""}
              </span>
            </p>
            <Link href={`/call/${s.id}`} className="mt-1 block font-medium underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>
              {s.name}
            </Link>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>{s.purpose}</p>
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>Looking for: {s.lookingFor}</p>
            <SquadUpButton squad={s} signedIn={signedIn} />
          </div>
        </MeyCard>
      ))}
      {squads.length === 0 && (
        <p className="text-sm sm:col-span-2" style={{ color: "var(--mey-text-muted)" }}>
          No squads match — clear the filters, or stand one up below.
        </p>
      )}
    </div>
  );
}
