"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMeyAuth } from "@meygod/auth";
import { MeyAxialCarousel } from "@meymatrix/ui/carousel";
import {
  MEY_CULTS,
  getCultDepth,
  getCultLore,
  MeyCultButton,
  MeyCultName,
  MeyCultTablet,
  MeyCryptoName,
} from "@meycult/core";
import SiteShell from "@/components/SiteShell";
import { getProfile, setJoinedCult, type MeycultProfile } from "@/lib/profile";

const ELEMENTS = MEY_CULTS.map((c) => c.element);

/**
 * /occult/boon — the cult prize select. A tablet titled "Choose your cult",
 * the axial selector, then the chosen cult (name + coin), its doctrine and
 * the part of the game it runs, the starting boon, and Initiate.
 */
export default function BoonPage() {
  const router = useRouter();
  const { user, loading } = useMeyAuth();
  const [profile, setProfile] = useState<MeycultProfile | null>(null);
  const [resolved, setResolved] = useState(false);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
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
      if (p?.joined_cult) {
        const i = MEY_CULTS.findIndex((c) => c.id === p.joined_cult);
        if (i >= 0) setIndex(i);
      }
      setResolved(true);
    });
    return () => {
      active = false;
    };
  }, [user, loading, router]);

  async function initiate() {
    if (!user) return;
    setBusy(true);
    setError(null);
    const err = await setJoinedCult(user.id, MEY_CULTS[index].id);
    if (err) {
      setError(err);
      setBusy(false);
      return;
    }
    const p = await getProfile(user.id);
    setBusy(false);
    if (p) setProfile(p);
  }

  const chosen = profile?.joined_cult
    ? MEY_CULTS.find((c) => c.id === profile.joined_cult) ?? null
    : null;
  const cult = chosen ?? MEY_CULTS[index];
  const lore = getCultLore(cult.id);
  const depth = getCultDepth(cult.id);

  return (
    <SiteShell cult="cross">
      <section className="relative z-10 mx-auto w-full max-w-[820px] px-6 pt-10 pb-24 sm:pt-6">
        {!resolved && <p className="text-center text-sm text-text-muted">Reading the codex…</p>}

        {resolved && (
          <MeyCultTablet>
            <h1
              className="text-center text-2xl uppercase tracking-[0.12em] text-white sm:text-3xl"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {chosen ? "Your allegiance is sealed" : "Choose your cult"}
            </h1>

            {/* Axial selector — the ring reserves a tall box that reads small,
                so pull the whitespace above/below it tight. */}
            <div className="-mt-4 -mb-12">
              <MeyAxialCarousel
                elements={ELEMENTS}
                value={index}
                onChange={setIndex}
                label="Choose your cult"
              />
            </div>

            <h2 className="text-center text-4xl sm:text-5xl">
              <MeyCultName name={cult.name} color={cult.color} />
            </h2>
            <p className="mt-1 text-center text-sm">
              <MeyCryptoName crypto={cult.crypto} color={cult.color} />
            </p>

            <div className="mx-auto mt-7 flex max-w-2xl flex-col gap-5 text-left">
              <section>
                <h3
                  className="text-sm font-bold uppercase tracking-[0.18em]"
                  style={{ fontFamily: "var(--font-heading)", color: cult.color }}
                >
                  The lore
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{lore.doctrine}</p>
              </section>
              <section>
                <h3
                  className="text-sm font-bold uppercase tracking-[0.18em]"
                  style={{ fontFamily: "var(--font-heading)", color: cult.color }}
                >
                  Its part of the game — the {cult.primary.label}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{depth.intro}</p>
              </section>
            </div>

            <div
              className="mx-auto mt-6 max-w-xl rounded-xl border p-4 text-center"
              style={{ borderColor: `${cult.color}44`, background: "rgba(0,0,0,0.3)" }}
            >
              <p className="text-[10px] uppercase tracking-[0.2em] text-text-muted">
                {chosen ? "You received" : "Your starting boon"}
              </p>
              <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-base text-text">
                <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                  {profile?.bonus_coin_amount ?? 222}
                </span>
                <MeyCryptoName crypto={cult.crypto} color={cult.color} />
                <span className="text-text-muted">+</span>
                <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                  {profile?.bonus_packs ?? 2}
                </span>
                <MeyCultName name={cult.name} color={cult.color} />
                <span>booster packs</span>
              </p>
              <p className="mt-2 text-[11px] text-text-muted">Granted when the veil lifts on 23 Oct 2026.</p>
            </div>

            {error && <p className="mt-4 text-center text-xs text-danger">{error}</p>}

            <div className="mt-6 flex justify-center">
              {chosen ? (
                <a href="/" className="meycult-button meycult-button--accent meycult-button--md">
                  Return to the cult
                </a>
              ) : (
                <MeyCultButton variant="accent" size="lg" onClick={initiate} disabled={busy}>
                  <span
                    style={{
                      fontFamily: "var(--font-heading)",
                      fontWeight: 700,
                      fontSize: "1.4rem",
                      lineHeight: 1.1,
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                    }}
                  >
                    {busy ? "Sealing…" : "Initiate"}
                  </span>
                </MeyCultButton>
              )}
            </div>
          </MeyCultTablet>
        )}
      </section>
    </SiteShell>
  );
}
