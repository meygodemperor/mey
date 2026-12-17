import type { Metadata } from "next";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import SwordConsole from "@/components/SwordConsole";
import SwordPanels from "@/components/SwordPanels";
import { getCouncilData, getSwordData } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Sword",
  description: "Your own account and record — voting power, delegations, your AI proxy, what you're helping with.",
  alternates: { canonical: "/sword" },
};

/** The sword seat (PLAN §7): your own account and record — voice
 *  (weight, delegations, proxy), mandates and calls you're in, and
 *  your account — above the notification console. */
export default async function Page() {
  const [data, council] = await Promise.all([getSwordData(), getCouncilData()]);
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.abyss,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.abyss,
  } as React.CSSProperties;
  const openFactors = council.issues
    .filter((i) => i.status === "open" && i.myFactors)
    .map((i) => ({ slug: i.slug, title: i.title, factors: i.myFactors! }));
  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="abyss"
        title="The Sword"
        accentLine="Your own stuff."
        intro="Your account and record: your voting power on live matters, what you're helping with, your delegations and your AI proxy — plus your public profile and your private settings."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <SwordPanels data={data} openFactors={openFactors} topics={council.topics} />
        <SwordConsole data={data} />
      </div>
    </section>
  );
}
