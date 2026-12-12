import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import EnlightenTabs from "@/components/enlighten/EnlightenTabs";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { topLevelNeighbors } from "@/components/seat/SeatTabs";

export const metadata: Metadata = {
  title: "Enlighten",
  description: "Enlighten — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten" },
  robots: { index: false, follow: true },
};

/**
 * The sky seat's front door — the mandala itself. It takes the whole
 * screen between the nav bars; picking the water eye (Journal) routes
 * to /enlighten/journal, the sky eye (Mandala) to /enlighten/mandala.
 */
export default function EnlightenPage() {
  return (
    <>
      <MeyPageChrome />
      <SeatSlugHeader
        title="Enlighten"
        centerHref="/transcend"
        prev={topLevelNeighbors("/enlighten").prev}
        next={topLevelNeighbors("/enlighten").next}
        eyes={[{ element: "sky", label: "Enlighten", href: "/enlighten" }]}
      />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <EnlightenTabs />
        </div>
      </section>
    </>
  );
}
