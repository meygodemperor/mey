import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import EnlightenStage from "@/components/enlighten/EnlightenStage";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";

export const metadata: Metadata = {
  title: "Journal",
  description: "Journal — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten/journal" },
  robots: { index: false, follow: true },
};

/** The journal shelf — reached by picking the water eye in the mandala. */
export default function JournalPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <section className="av-section-tight" style={{ paddingTop: 0, paddingBottom: 0 }}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-[clamp(1.15rem,4vw,3rem)]">
          <div className="relative z-20">
          <SeatSlugHeader
            title="Journal"
            centerHref="/enlighten"
            eyes={[
              { element: "sky", label: "Enlighten", href: "/enlighten" },
              { element: "water", label: "Journal", href: "/enlighten/journal" },
            ]}
            prev={{ label: "Mandala", href: "/enlighten/mandala" }}
            next={{ label: "Mandala", href: "/enlighten/mandala" }}
          />
          </div>
          <EnlightenStage />
        </div>
      </section>
    </>
  );
}
