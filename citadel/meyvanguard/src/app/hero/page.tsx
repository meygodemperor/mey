import type { Metadata } from "next";
import DirectionHeader from "@/components/DirectionHeader";
import { DirectionBlockView } from "@/components/DirectionBlocks";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";

const spec = directionPage("sun");

export const metadata: Metadata = {
  title: "Hero",
  description: spec.intro,
  alternates: { canonical: "/hero" },
};

/**
 * The Hero seat — identity: the founding values as cards, how a hero
 * is made, and the doctrine of stewardship behind both. (The other
 * six seats reuse their landing boards; the Hero has no board of its
 * own on the landing, so this page is built from its spec blocks.)
 */
export default function Page() {
  return (
    <>
      <section className="vg-section">
        <DirectionHeader element="sun" title={spec.title} accentLine={spec.accentLine} intro={spec.intro} />
        <div className="mx-auto grid w-full max-w-5xl gap-14">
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
