"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect, MeyTextarea } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { CORPS, KIND_POINTS } from "@/lib/rank";
import type { HeroConsoleData } from "@/lib/board-types";
import HeroCardView from "./HeroCard";

/**
 * HeroConsole — profile editor (ward/corps/avatar upload to the
 * meyvanguard-avatars bucket), "log an act" (pending → verified only
 * at neighbour quorum), endorsements of neighbours' pending acts,
 * and my deed timeline from the acts ledger.
 */
export default function HeroConsole({ data }: { data: HeroConsoleData }) {
  const router = useRouter();
  const { card } = data;
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [profile, setProfile] = useState({
    displayName: card.displayName,
    wardId: data.wards.find((w) => w.slug === card.wardSlug)?.id ?? data.wards[0]?.id ?? "",
    corps: card.corps || CORPS[0],
    skill: card.skill,
    lookingFor: card.lookingFor,
    openToSquad: card.openToSquad,
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [actForm, setActForm] = useState({ title: "", kind: "repair", wardId: data.wards.find((w) => w.slug === card.wardSlug)?.id ?? "", tags: "", detail: "" });

  async function post(payload: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    const res = await fetch("/api/hero", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) throw new Error(typeof json?.error === "string" ? json.error : "That didn't take.");
    return json;
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setBusy("profile");
    setError(null);
    setNotice(null);
    try {
      let avatarPath: string | undefined;
      if (avatarFile) {
        const sb = getBrowserClient();
        const { data: userData } = await sb.auth.getUser();
        const uid = userData.user?.id;
        if (!uid) throw new Error("Sign in to upload an avatar.");
        const ext = avatarFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        avatarPath = `${uid}/avatar-${Date.now()}.${ext}`;
        const { error: uploadError } = await sb.storage.from("meyvanguard-avatars")
          .upload(avatarPath, avatarFile, { contentType: avatarFile.type, upsert: true });
        if (uploadError) throw new Error(`Avatar upload failed: ${uploadError.message}`);
      }
      await post({ action: "profile", ...profile, wardId: profile.wardId || null, ...(avatarPath ? { avatarPath } : {}) });
      setNotice("Profile saved to the roll.");
      setAvatarFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profile didn't save.");
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  async function logAct(e: FormEvent) {
    e.preventDefault();
    setBusy("log-act");
    setError(null);
    setNotice(null);
    try {
      const tags = actForm.tags.split(",").map((t) => t.trim()).filter(Boolean);
      const json = await post({ action: "log-act", title: actForm.title.trim(), kind: actForm.kind, wardId: actForm.wardId || undefined, tags, detail: actForm.detail.trim() });
      setNotice(`Logged pending — ${json?.points} points mint when ${2} neighbours endorse it at quorum.`);
      setActForm({ title: "", kind: "repair", wardId: actForm.wardId, tags: "", detail: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The act didn't log.");
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  async function endorse(actionId: string) {
    setBusy(`endorse:${actionId}`);
    setError(null);
    setNotice(null);
    try {
      const json = await post({ action: "endorse", actionId });
      setNotice(json?.verified ? "Quorum reached — act verified, points minted." : "Endorsed. Your neighbours' quorum is closer.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Endorsement didn't land.");
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  const kinds = Object.entries(KIND_POINTS);

  return (
    <div className="grid gap-4" data-hero-console>
      <HeroCardView card={card} />

      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Profile editor</p>
          <form onSubmit={saveProfile} className="mt-3 grid gap-3">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="hero-display-name">Display name</MeyLabel>
              <MeyInput id="hero-display-name" value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="hero-ward">Ward</MeyLabel>
                <MeySelect id="hero-ward" value={profile.wardId} onChange={(e) => setProfile({ ...profile, wardId: e.target.value })}>
                  {data.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="hero-corps">Corps</MeyLabel>
                <MeySelect id="hero-corps" value={profile.corps} onChange={(e) => setProfile({ ...profile, corps: e.target.value })}>
                  {CORPS.map((c) => <option key={c} value={c}>{c}</option>)}
                </MeySelect>
              </div>
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="hero-skill">Skill</MeyLabel>
              <MeyInput id="hero-skill" value={profile.skill} onChange={(e) => setProfile({ ...profile, skill: e.target.value })} placeholder="Grid & water repairs" />
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="hero-looking">Looking for (Call pool)</MeyLabel>
              <MeyInput id="hero-looking" value={profile.lookingFor} onChange={(e) => setProfile({ ...profile, lookingFor: e.target.value })} placeholder="A Squad for the water mains" />
            </div>
            <label className="flex flex-wrap items-center gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              <input type="file" accept="image/*" aria-label="Avatar upload" className="min-w-0 max-w-full flex-1" onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)} />
              Avatar (optional)
            </label>
            <label className="flex items-center gap-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              <input type="checkbox" checked={profile.openToSquad} onChange={(e) => setProfile({ ...profile, openToSquad: e.target.checked })} />
              Open to squads — appear in the Call raise-hand pool
            </label>
            <MeyButton type="submit" size="sm" disabled={busy === "profile"}>{busy === "profile" ? "Saving…" : "Save profile"}</MeyButton>
          </form>
        </MeyCard>

        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Log an act</p>
          <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Lands pending. Neighbours endorse it; at quorum it verifies and points mint into your rank.
          </p>
          <form onSubmit={logAct} className="mt-3 grid gap-3">
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="act-title">What did you do?</MeyLabel>
              <MeyInput id="act-title" value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} placeholder="Cleared the stormwater grate at Old Oak" required />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="act-kind">Kind · auto-points</MeyLabel>
                <MeySelect id="act-kind" value={actForm.kind} onChange={(e) => setActForm({ ...actForm, kind: e.target.value })}>
                  {kinds.map(([k, pts]) => <option key={k} value={k}>{k} · {pts} pts</option>)}
                </MeySelect>
              </div>
              <div className="grid gap-1.5">
                <MeyLabel htmlFor="act-ward">Ward</MeyLabel>
                <MeySelect id="act-ward" value={actForm.wardId} onChange={(e) => setActForm({ ...actForm, wardId: e.target.value })}>
                  <option value="">My ward</option>
                  {data.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </MeySelect>
              </div>
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="act-tags">Tags (comma-separated)</MeyLabel>
              <MeyInput id="act-tags" value={actForm.tags} onChange={(e) => setActForm({ ...actForm, tags: e.target.value })} placeholder="water, mains" />
            </div>
            <div className="grid gap-1.5">
              <MeyLabel htmlFor="act-detail">Detail</MeyLabel>
              <MeyTextarea id="act-detail" rows={2} value={actForm.detail} onChange={(e) => setActForm({ ...actForm, detail: e.target.value })} placeholder="Where, who, what changed…" />
            </div>
            <MeyButton type="submit" size="sm" disabled={busy === "log-act"}>{busy === "log-act" ? "Logging…" : "Log the act"}</MeyButton>
          </form>
        </MeyCard>
      </div>

      {notice && <p className="text-sm font-medium" style={{ color: "var(--mey-accent2)" }} role="status">{notice}</p>}
      {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--mey-danger)" }}>{error}</p>}

      <MeyCard className="p-5 text-left sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>Awaiting neighbours · verify by endorsement</p>
        {data.pendingActs.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing pending. Log an act — or wait for a neighbour&apos;s.</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {data.pendingActs.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--mey-line)" }}>
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }}>{a.title}</p>
                  <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                    {a.heroName} · {a.wardName} · {a.kind} · {a.points} pts · {a.createdLabel}
                  </p>
                  <p className="mt-1 font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>
                    {"●".repeat(a.endorsements)}{"○".repeat(Math.max(0, a.quorum - a.endorsements))} {a.endorsements}/{a.quorum} neighbours
                  </p>
                </div>
                {a.mine ? (
                  <span className="rounded-full border px-3 py-1 text-xs" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                    Yours — awaiting neighbours
                  </span>
                ) : a.myEndorsement ? (
                  <span className="rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: "var(--dir-accent, #ff4400)", color: "var(--dir-accent, #ff4400)" }}>
                    Endorsed ✓
                  </span>
                ) : (
                  <button type="button" disabled={busy === `endorse:${a.id}`} onClick={() => void endorse(a.id)}
                    className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                    style={{ background: "var(--dir-accent, #ff4400)" }}>
                    {busy === `endorse:${a.id}` ? "…" : "Endorse"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </MeyCard>

      <MeyCard className="p-5 text-left sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>My deeds · acts ledger</p>
        {card.acts.length === 0 ? (
          <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>No acts yet — log your first above.</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {card.acts.map((a) => (
              <li key={a.id} className="border-t pt-3" style={{ borderColor: "var(--mey-line)" }}>
                <p className="text-sm font-semibold" style={{ color: "var(--mey-text)" }}>
                  {a.title}{" "}
                  <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
                    style={a.status === "verified" ? { background: "rgba(22,163,74,.18)", color: "#16a34a" } : { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                    {a.status}
                  </span>
                </p>
                <p className="text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {a.kind} · {a.points} pts · {a.endorsements}/{a.quorum} endorsements · {a.createdLabel}
                  {a.campaignTitle ? ` · ${a.campaignTitle}` : ""}
                  {a.tags.length ? ` · ${a.tags.join(", ")}` : ""}
                </p>
                {a.detail && <p className="mt-0.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>{a.detail}</p>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs" style={{ color: "var(--mey-text-muted)" }}>
          Public card: <Link href={`/hero/${card.slug}`} className="underline underline-offset-4">/hero/{card.slug}</Link>
        </p>
      </MeyCard>
    </div>
  );
}
