import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import QuestsStage from "@/components/quests/QuestsStage";

export const metadata: Metadata = {
  title: "Quests",
  description: "Quests — the water seat of MeyAvatar.",
  alternates: { canonical: "/quests/quests" },
  robots: { index: false, follow: true },
};

/** The water seat shelf — mock quest cards left, empty detail panel right. */
export default function QuestsShelfPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight" style={{ paddingBottom: 0 }}>
        <div className="grid gap-6 px-[clamp(1.15rem,4vw,3rem)]">
          <SeatSlugHeader
            title="Quests"
            centerHref="/quests"
            eyes={[
              { element: "water", label: "Quests", href: "/quests" },
              { element: "water", label: "Quests", href: "/quests/quests" },
            ]}
          />
          <QuestsStage />
        </div>
      </section>
    </>
  );
}
