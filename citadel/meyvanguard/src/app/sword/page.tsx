import type { Metadata } from "next";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import DirectionTail from "@/components/DirectionTail";
import SwordConsole from "@/components/SwordConsole";
import { directionPage } from "@/lib/directions";
import { getSwordData } from "@/lib/server-data";

const spec = directionPage("abyss");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/sword" },
};

/** The sword seat — the signed-in hero's command console: my council,
 *  squads, academy, agency, and the realtime notification centre. */
export default async function Page() {
  const data = await getSwordData();
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.abyss,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.abyss,
  } as React.CSSProperties;
  return (
    <>
      <section className="vg-section" style={style}>
        <DirectionHeader
          element="abyss"
          title="The Sword"
          accentLine="The machine that gives power back."
          intro="Your command seat — what your voice is doing, what your squads are saying, what's due, and what's ringing the bell."
        />
        <div className="mx-auto w-full max-w-4xl">
          <SwordConsole data={data} />
        </div>
      </section>
      <DirectionTail spec={spec} />
    </>
  );
}
