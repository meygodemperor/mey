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
 * /occult/boon — the cult prize select. Everything lives in the tablet:
 * the chosen cult (name + coin), the axial selector, a paragraph of lore,
 * the starting boon, and the Initiate button.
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
            <p
              className="text-center text-[11px] uppercase tracking-[0.25em] text-accent"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {chosen ? "Your allegiance is sealed" : "Choose your cult"}
            </p>

            <h1 className="mt-2 text-center text-4xl sm:text-5xl">
              <MeyCultName name={cult.name} color={cult.color} />
            </h1>
            <p className="mt-1 text-center text-sm">
              <MeyCryptoName crypto={cult.crypto} color={cult.color} />
            </p>

            {/* Axial selector — pulled in tight: the ring reserves a tall box
                but reads small, so trim the vertical whitespace. */}
            <div className="-my-6 sm:-my-8">
              <MeyAxialCarousel
                elements={ELEMENTS}
                value={index}
                onChange={setIndex}
                label="Choose your cult"
              />
            </div>

            <p className="mt-2 text-center text-sm italic text-text-muted">{lore.creed}</p>

            <div className="mx-auto mt-7 flex max-w-2xl flex-col gap-6 text-left">
              {depth.sections.map((s) => (
                <section key={s.title}>
                  <h3
                    className="text-sm font-bold uppercase tracking-[0.18em]"
                    style={{ fontFamily: "var(--font-heading)", color: cult.color }}
                  >
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                    {s.lines.join(" ")}
                  </p>
                </section>
              ))}
            </div>

            <div
              className="mx-auto mt-6 max-w-xl rounded-xl border p-4 text-center"
              style={{ borderColor: `${cult.color}44`, background: "rgba(0,0,0,0.3)" }}
            >
              <p className="text-[10px] uppercase tracking-[0.2em] text-text-muted">Your starting boon</p>
              <p className="mt-1 text-lg text-text">
                <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                  {profile?.bonus_coin_amount ?? 222}
                </span>{" "}
                {cult.crypto} +{" "}
                <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                  {profile?.bonus_packs ?? 2}
                </span>{" "}
                {cult.name} booster packs
              </p>
              <p className="mt-1 text-[11px] text-text-muted">Granted when the veil lifts on 23 Oct 2026.</p>
            </div>

            {error && <p className="mt-4 text-center text-xs text-danger">{error}</p>}

            <div className="mt-6 flex justify-center">
              {chosen ? (
                <a href="/" className="meycult-button meycult-button--accent meycult-button--md">
                  Return to the cult
                </a>
              ) : (
                <MeyCultButton variant="accent" size="md" onClick={initiate} disabled={busy}>
                  {busy ? "Sealing…" : `Initiate as ${cult.name}`}
                </MeyCultButton>
              )}
            </div>
          </MeyCultTablet>
        )}
      </section>
    </SiteShell>
  );
}
