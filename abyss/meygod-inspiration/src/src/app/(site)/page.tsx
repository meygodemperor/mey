"use client";

import { useState } from "react";
import ThemeStage from "@/components/ThemeStage";
import CustomizeTab from "@/components/CustomizeTab";
import { Navbar, Footer } from "@/components/Chrome";
import {
  ALLIES,
  AbyssTeaser,
  AllySection,
  BreathPacer,
  CrisisClock,
  Debrief,
  Hero,
  PowerSeedlings,
  ProofStrip,
  SagaTeaser,
  StreakChain,
  TenetsTicker,
  TrialBoard,
} from "@/components/LandingSections";

const FOLDED: Record<string, React.ReactNode> = {
  fire: <TrialBoard />,
  air: <BreathPacer />,
  water: <SagaTeaser />,
  earth: <StreakChain />,
  sky: <><PowerSeedlings /><CrisisClock /></>,
  abyss: <AbyssTeaser />,
};

export default function HomePage() {
  const [customizing, setCustomizing] = useState(false);
  return (
    <>
      <ThemeStage />
      <Navbar />
      <main className="relative z-10">
        <Hero />
        <ProofStrip />
        {ALLIES.map((config) => (
          <AllySection key={config.id} config={config}>
            {FOLDED[config.id]}
          </AllySection>
        ))}
        <Debrief />
        <TenetsTicker />
      </main>
      <Footer onCustomize={() => setCustomizing(true)} />
      {customizing && <CustomizeTab onClose={() => setCustomizing(false)} />}
    </>
  );
}
