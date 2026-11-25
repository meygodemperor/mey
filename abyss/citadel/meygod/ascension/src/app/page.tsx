import { Fragment, type CSSProperties } from "react";
import {
  MeyBackgroundStage,
  MeyShrineNav,
  MeyGodHeroSection,
  MeyGodProofStrip,
  MeyAllies,
  MeyGodAllySection,
  MeyGodDebrief,
  MeyGodTenetsTicker,
  MeyGodTrialBoard,
  MeyGodBreathPacer,
  MeyGodSagaTeaser,
  MeyGodStreakChain,
  MeyGodPowerSeedlings,
  MeyGodCrisisClock,
  MeyGodAbyssTeaser,
  type MeyShrineSigil,
} from "@meygod/core";

/** Folded training teasers — one per direction, rendered inside its ally section. */
const FOLDED: Record<string, React.ReactNode> = {
  fire: <MeyGodTrialBoard />,
  air: <MeyGodBreathPacer />,
  water: <MeyGodSagaTeaser />,
  earth: <MeyGodStreakChain />,
  sky: (
    <>
      <MeyGodPowerSeedlings />
      <MeyGodCrisisClock />
    </>
  ),
  abyss: <MeyGodAbyssTeaser />,
};

const NAV_LEFT: MeyShrineSigil[] = [
  { href: "#abyss", label: "Citadel", brand: "vanguard", title: "The Citadel" },
  { href: "/trials", label: "Trials", brand: "foundry", title: "Trials" },
  { href: "#fire", label: "Challenge", brand: "cult", title: "Challenge" },
];

const NAV_RIGHT: MeyShrineSigil[] = [
  { href: "#water", label: "Saga", brand: "hero", title: "Saga" },
  { href: "#air", label: "Meditation", brand: "buddy", title: "Meditation" },
  { href: "#sky", label: "Transcend", brand: "empire", title: "Transcend" },
];

const NAV_CENTER: MeyShrineSigil = {
  href: "#top",
  label: "Ascension",
  brand: "god",
  title: "MeyGod",
};

export default function AscensionHome() {
  return (
    <>
      <MeyBackgroundStage />
      <MeyShrineNav
        left={NAV_LEFT}
        right={NAV_RIGHT}
        center={NAV_CENTER}
        brand="meygod"
        motion="auto"
      />
      <main className="relative z-10">
        <MeyGodHeroSection />
        <MeyGodProofStrip />
        {MeyAllies.map((config, i) => (
          <Fragment key={config.id}>
            {i > 0 && (
              <div
                className="section-divider"
                style={{ "--section-divider-color": `${config.fill}80` } as CSSProperties}
              />
            )}
            <MeyGodAllySection config={config}>{FOLDED[config.id]}</MeyGodAllySection>
          </Fragment>
        ))}
        <MeyGodDebrief />
        <MeyGodTenetsTicker />
      </main>
      <footer className="relative z-10 border-t-2 border-[#1a0b0b] bg-white/80 px-6 py-12 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
          Die to the old self. Devote yourself. Become.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
          {["Fire", "Air", "Water", "Earth", "Sky", "Abyss"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <p className="mt-6 text-xs text-[var(--color-caption)]">
          © 2026 MeyGod — the religion of superheroes.
        </p>
      </footer>
    </>
  );
}
