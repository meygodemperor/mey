import type { Metadata } from "next";
import DirectionHeader from "@/components/DirectionHeader";
import { DirectionBlockView } from "@/components/DirectionBlocks";
import DirectionTail from "@/components/DirectionTail";
import HeroConsole from "@/components/HeroConsole";
import { directionPage } from "@/lib/directions";
import { getHeroConsole } from "@/lib/server-data";

const spec = directionPage("sun");

export const metadata: Metadata = {
  title: "Hero",
  description: spec.intro,
  alternates: { canonical: "/hero" },
};

/**
 * The Hero seat — identity as a working console: profile editor +
 * avatar, public Hero Card with ledger-derived rank and badges,
 * log-an-act (pending → verified at neighbour quorum), endorsements,
 * stewardship offices — then the founding values and doctrine.
 */
export default async function Page() {
  const data = await getHeroConsole();
  return (
    <>
      <section className="vg-section">
        <DirectionHeader element="sun" title={spec.title} accentLine={spec.accentLine} intro={spec.intro} />
        <div className="mx-auto w-full max-w-4xl">
          {data ? (
            <HeroConsole data={data} />
          ) : (
            <p className="text-center text-sm" style={{ color: "var(--mey-text-muted)" }}>
              Your seat didn&apos;t load — sign in again to open your Hero card.
            </p>
          )}
        </div>
        <div className="mx-auto mt-14 grid w-full max-w-5xl gap-14">
          {spec.blocks
            .filter((b) => b.kind !== "doctrine")
            .map((block, i) => (
              <DirectionBlockView key={i} block={block} />
            ))}
        </div>
      </section>
      <DirectionTail spec={spec} />
    </>
  );
}
