"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMeyAuth } from "@meygod/auth";
import { MeyEye } from "@meygod/core";
import { MEY_CULTS, getCultLore, MeyCultButton, MeyCultCard, MeyCryptoName } from "@meycult/core";
import SiteShell from "@/components/SiteShell";
import { getProfile, setJoinedCult, type MeycultProfile } from "@/lib/profile";

/**
 * /occult/boon — the cult prize select. Shown only to a signed-in player who
 * hasn't chosen yet: reading a paragraph per cult is a vibe check before you
 * lock your allegiance and claim your starting boon.
 */
export default function BoonPage() {
  const router = useRouter();
  const { user, loading } = useMeyAuth();
  const [profile, setProfile] = useState<MeycultProfile | null>(null);
  const [resolved, setResolved] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/occult/initiate");
      return;
    }
    let active = true;
    getProfile(user.id).then((p) => {
      if (!active) return;
      setProfile(p);
      setResolved(true);
    });
    return () => {
      active = false;
    };
  }, [user, loading, router]);

  async function initiate(cultId: string) {
    if (!user) return;
    setBusy(cultId);
    setError(null);
    const err = await setJoinedCult(user.id, cultId);
    if (err) {
      setError(err);
      setBusy(null);
      return;
    }
    const p = await getProfile(user.id);
    setBusy(null);
    if (p) setProfile(p);
  }

  const chosen = profile?.joined_cult
    ? MEY_CULTS.find((c) => c.id === profile.joined_cult) ?? null
    : null;

  return (
    <SiteShell cult="cross">
      <section className="relative z-10 mx-auto w-full max-w-[1000px] px-6 pt-10 pb-24 sm:pt-6">
        <div className="mb-8 text-center">
          <p className="text-[11px] uppercase tracking-[0.25em] text-accent" style={{ fontFamily: "var(--font-mono)" }}>
            MeyCross · the boon
          </p>
          <h1 className="mt-2 text-3xl uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-heading)" }}>
            {chosen ? "Your allegiance is sealed" : "Choose your cult"}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-text-muted">
            {chosen
              ? "The rite is done. These are yours when the veil lifts."
              : "Read each cult. Pick the one that reads you back — you can change it later."}
          </p>
        </div>

        {!resolved && <p className="text-center text-sm text-text-muted">Reading the codex…</p>}

        {resolved && chosen && (
          <MeyCultCard variant="depth" className="mx-auto max-w-xl p-6 text-center">
            <span className="mx-auto block h-[84px] w-[84px]">
              <MeyEye brand={chosen.eye} accent={chosen.color} glow={chosen.color} size={84} />
            </span>
            <p className="mt-3 text-[11px] uppercase tracking-[0.25em]" style={{ color: chosen.color, fontFamily: "var(--font-mono)" }}>
              You are initiated
            </p>
            <h2 className="mt-1 text-2xl uppercase tracking-[0.06em] text-white" style={{ fontFamily: "var(--font-heading)" }}>
              {chosen.name}
            </h2>
            <div className="mt-5 rounded-xl border border-white/10 bg-black/30 p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-text-muted">Your starting boon</p>
              <p className="mt-2 text-lg text-text">
                <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                  {profile?.bonus_coin_amount ?? 222}
                </span>{" "}
                {chosen.crypto} +{" "}
                <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                  {profile?.bonus_packs ?? 2}
                </span>{" "}
                {chosen.name} booster packs
              </p>
              <p className="mt-2 text-[11px] text-text-muted">Granted when the veil lifts on 23 Oct 2026.</p>
            </div>
            <a href="/" className="meycult-button meycult-button--accent meycult-button--md mt-6 inline-block">
              Return to the cult
            </a>
          </MeyCultCard>
        )}

        {resolved && !chosen && (
          <>
            {error && <p className="mb-4 text-center text-xs text-danger">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MEY_CULTS.map((c) => {
                const lore = getCultLore(c.id);
                return (
                  <MeyCultCard key={c.id} variant="glow" className="flex flex-col gap-3 p-5 text-left">
                    <div className="flex items-center gap-3">
                      <span className="block h-[44px] w-[44px] shrink-0">
                        <MeyEye brand={c.eye} accent={c.color} glow={false} size={44} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold uppercase tracking-[0.08em]" style={{ fontFamily: "var(--font-heading)", color: c.color }}>
                          {c.name}
                        </p>
                        <MeyCryptoName crypto={c.crypto} color={c.color} />
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-text-muted">{lore.doctrine}</p>
                    <p className="mt-auto text-[11px] text-text-muted" style={{ fontFamily: "var(--font-mono)" }}>
                      Boon · 222 {c.crypto} + 2 booster packs
                    </p>
                    <MeyCultButton
                      variant="accent"
                      size="sm"
                      onClick={() => initiate(c.id)}
                      disabled={busy !== null}
                    >
                      {busy === c.id ? "Sealing…" : "Initiate"}
                    </MeyCultButton>
                  </MeyCultCard>
                );
              })}
            </div>
          </>
        )}
      </section>
    </SiteShell>
  );
}
