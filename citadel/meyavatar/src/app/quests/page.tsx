import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import { QuestsTabs } from "@/components/seat/SeatTabs";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { topLevelNeighbors } from "@/components/seat/SeatTabs";

export const metadata: Metadata = {
  title: "Quests",
  description: "Quests — the water seat of MeyAvatar.",
  alternates: { canonical: "/quests" },
  robots: { index: false, follow: true },
};

/** The water seat's front door — its mandala; Quests rides the water eye. */
export default function QuestsPage() {
  return (
    <>
      <MeyPageChrome />
      <SeatSlugHeader
        title="Quests"
        centerHref="/transcend"
        prev={topLevelNeighbors("/quests").prev}
        next={topLevelNeighbors("/quests").next}
        eyes={[{ element: "water", label: "Quests", href: "/quests" }]}
      />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <QuestsTabs />
        </div>
      </section>
    </>
  );
}
