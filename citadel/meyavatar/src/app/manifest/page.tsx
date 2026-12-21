import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import { ManifestTabs } from "@/components/seat/SeatTabs";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { topLevelNeighbors } from "@/components/seat/SeatTabs";

export const metadata: Metadata = {
  title: "Manifest",
  description: "Manifest — the earth seat of MeyAvatar.",
  alternates: { canonical: "/manifest" },
  robots: { index: false, follow: true },
};

/** The earth seat's front door — its mandala; Manifest rides the earth eye. */
export default function ManifestPage() {
  return (
    <>
      <MeyPageChrome />
      <SeatSlugHeader
        title="Manifest"
        centerHref="/transcend"
        prev={topLevelNeighbors("/manifest").prev}
        next={topLevelNeighbors("/manifest").next}
        eyes={[{ element: "earth", label: "Manifest", href: "/manifest" }]}
      />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <ManifestTabs />
        </div>
      </section>
    </>
  );
}
