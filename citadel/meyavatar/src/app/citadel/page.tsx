import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import { CitadelTabs } from "@/components/seat/SeatTabs";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { topLevelNeighbors } from "@/components/seat/SeatTabs";

export const metadata: Metadata = {
  title: "Citadel",
  description: "Citadel — the board's history, the air seat of MeyAvatar.",
  alternates: { canonical: "/citadel" },
  robots: { index: false, follow: true },
};

/** The air seat's front door — its mandala; History rides the abyss eye. */
export default function CitadelPage() {
  return (
    <>
      <MeyPageChrome />
      <SeatSlugHeader
        title="Citadel"
        centerHref="/transcend"
        prev={topLevelNeighbors("/citadel").prev}
        next={topLevelNeighbors("/citadel").next}
        eyes={[{ element: "air", label: "Citadel", href: "/citadel" }]}
      />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <CitadelTabs />
        </div>
      </section>
    </>
  );
}
