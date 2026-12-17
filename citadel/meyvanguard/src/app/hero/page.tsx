import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard } from "@meymatrix/ui";
import DirectionHeader from "@/components/DirectionHeader";
import HeroConsole from "@/components/HeroConsole";
import { getHeroConsole, getHeroDirectory } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Hero",
  description: "Anyone can be a hero — the people who step in and help. The roll, the directory, and your own record.",
  alternates: { canonical: "/hero" },
};

/** The hero seat (PLAN §7): the public layer of people who help —
 *  the roll and directory, ranks earned by verified acts — then, for
 *  signed-in heroes, their own console (profile, acts, endorsements). */
export default async function Page() {
  const [directory, consoleData] = await Promise.all([getHeroDirectory(), getHeroConsole()]);
  return (
    <>
      <section className="vg-section">
        <DirectionHeader
          element="sun"
          title="The Hero"
          accentLine="Anyone can be a hero."
          intro="A hero is a guardian of society — not a politician, not a caste. When there's a disagreement or a breakdown, heroes are the people who step in and help, in any form. Anyone can be one; voting is only one way they help."
        />
        <div className="mx-auto grid w-full max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {directory.map((h) => (
            <MeyCard key={h.id} className="p-4 text-left">
              <Link href={`/hero/${h.slug}`} className="font-semibold underline-offset-4 hover:underline" style={{ color: "var(--mey-text)" }}>
                {h.displayName}
              </Link>{" "}
              <span className="font-mono text-[11px]" style={{ color: "var(--mey-text-muted)" }}>{h.handle}</span>
              <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                {h.placeLabel || h.wardName || "South Africa"}
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                Rank {h.actsRank} · {h.verifiedActs} verified act{h.verifiedActs === 1 ? "" : "s"}
                {h.lookingFor ? ` · looking for: ${h.lookingFor}` : ""}
                {h.openToHelp ? " · open to help" : ""}
              </p>
            </MeyCard>
          ))}
          {directory.length === 0 && (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>The roll is empty so far — be the first name on it.</p>
          )}
        </div>

        <div className="mx-auto mt-12 w-full max-w-4xl">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--mey-text-muted)" }}>
            Your hero record
          </p>
          {consoleData ? (
            <HeroConsole data={consoleData} />
          ) : (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
              <Link href="/login?next=/hero" className="underline underline-offset-4">Take a seat</Link> to open your record — log acts, earn rank by helping, and shape your card.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
