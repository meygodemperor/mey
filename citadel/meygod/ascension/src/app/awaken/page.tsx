import type { Metadata } from "next";
import {
  MeyBackgroundStage,
  MeyButton,
  MeyShrineNav,
  MeyTagBox,
  MeyTeaser,
  MeyTeaserCountdown,
  MeyWordmark,
  type MeyShrineSigil,
} from "@meygod/core";
import { AWAKEN_AT, AWAKEN_DAY_LABEL, AWAKEN_LOCAL_LABEL } from "@/lib/awaken";

export const metadata: Metadata = {
  title: "MeyGod Awaken — The app awakens",
  description:
    "Awaken Superhero — the MeyGod app releases Sun 4 Oct 2026, 16:00 SAST. Train the six, seal your Power, carry the fire.",
};

const NAV_CENTER: MeyShrineSigil = {
  href: "/",
  label: "Ascension",
  brand: "god",
  title: "MeyGod",
};

const RELEASE_CARDS = [
  {
    n: "1",
    t: "Train the six",
    d: "Fire, Air, Water, Earth, Sky, Abyss — one discipline every day.",
  },
  {
    n: "2",
    t: "Seal your Power",
    d: "Scores sealed daily, ranks witnessed — the sun adds up.",
  },
  {
    n: "3",
    t: "Carry the fire",
    d: "Die to the old self. Return with fire when the app drops.",
  },
];

export default function AwakenPage() {
  return (
    <>
      <MeyBackgroundStage />
      <MeyShrineNav left={[]} right={[]} center={NAV_CENTER} brand="meygod" motion="auto" />
      <main className="relative z-10">
        <MeyTeaser
          brand="meygod"
          eyebrow={<MeyTagBox color="red" alt>App release</MeyTagBox>}
          title={<MeyWordmark className="text-6xl sm:text-7xl md:text-8xl" />}
          subtext="AWAKEN SUPERHERO"
          dayLabel={AWAKEN_DAY_LABEL}
          tzLabel="SAST"
          localLabel={AWAKEN_LOCAL_LABEL}
          countdown={<MeyTeaserCountdown target={AWAKEN_AT} />}
          actions={
            <>
              <MeyButton brand="meygod" href="/awaken/countdown" tone="primary">
                Full countdown
              </MeyButton>
              <MeyButton brand="meygod" href="/" tone="secondary">
                Enter the shrine
              </MeyButton>
            </>
          }
        >
          <div className="mx-auto grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
            {RELEASE_CARDS.map((c) => (
              <div key={c.n} className="landing-card p-4 text-center">
                <div
                  className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
                  style={{ border: "2px solid var(--color-accent)", color: "var(--color-accent)" }}
                >
                  {c.n}
                </div>
                <h3
                  className="text-sm font-bold uppercase tracking-wider"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {c.t}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                  {c.d}
                </p>
              </div>
            ))}
          </div>
        </MeyTeaser>
      </main>
    </>
  );
}
