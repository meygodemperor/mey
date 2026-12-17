import type { Metadata } from "next";
import { MeyCard } from "@meymatrix/ui";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "@/components/DirectionHeader";
import AcademyGuides from "@/components/AcademyGuides";
import { LEXICON } from "@/lib/lexicon";
import { getAcademyGuidesData } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Academy",
  description: "In-app guidance: how everything works, and the information relevant to whatever you're voting on.",
  alternates: { canonical: "/academy" },
};

/** The academy seat (PLAN §5.4/§10.3): the guide library on the
 *  kit Academy system, plus the lexicon — the standardised Mey words
 *  in their plain, grounded meanings. No gating anywhere. */
export default async function Page() {
  const data = await getAcademyGuidesData();
  const style = {
    "--dir-accent": ELEMENT_ACCENTS.fire,
    "--dir-accent-ink": ELEMENT_ACCENTS_INK.fire,
  } as React.CSSProperties;
  return (
    <section className="vg-section" style={style}>
      <DirectionHeader
        element="fire"
        title="The Academy"
        accentLine="How everything works."
        intro="Guidance for the whole platform — and the information relevant to whatever you're voting on, right where you vote. Nothing here gates anything: anyone can propose, vote and help instantly."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-6">
        <AcademyGuides guides={data.guides} signedIn={data.signedIn} />
        <MeyCard className="p-5 text-left sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
            The lexicon · the same words, in every Mey app
          </p>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {LEXICON.map((e) => (
              <div key={e.word} className="border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
                <dt className="font-semibold" style={{ color: "var(--mey-text)" }}>
                  {e.word}
                  {e.clauses ? (
                    <span className="ml-2 font-mono text-[10px] font-normal" style={{ color: "var(--mey-text-muted)" }}>
                      cl. {e.clauses.join(", ")}
                    </span>
                  ) : null}
                </dt>
                <dd className="mt-0.5 text-sm" style={{ color: "var(--mey-text-muted)" }}>{e.plain}</dd>
                <dd className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: "var(--mey-text-muted)" }}>{e.home}</dd>
              </div>
            ))}
          </dl>
        </MeyCard>
      </div>
    </section>
  );
}
