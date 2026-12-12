import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import { EvolveTabs } from "@/components/seat/SeatTabs";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { topLevelNeighbors } from "@/components/seat/SeatTabs";

export const metadata: Metadata = {
  title: "Evolve",
  description: "Evolve — the earth seat of MeyAvatar.",
  alternates: { canonical: "/evolve" },
  robots: { index: false, follow: true },
};

/** The earth seat's front door — its mandala; Tools rides earth, Skills the sun. */
export default function EvolvePage() {
  return (
    <>
      <MeyPageChrome />
      {/* Tab select always at the top: depth zero is just the section eye. */}
      <SeatSlugHeader
        title="Evolve"
        centerHref="/transcend"
        prev={topLevelNeighbors("/evolve").prev}
        next={topLevelNeighbors("/evolve").next}
        eyes={[{ element: "earth", label: "Evolve", href: "/evolve" }]}
      />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <EvolveTabs />
        </div>
      </section>
    </>
  );
}
