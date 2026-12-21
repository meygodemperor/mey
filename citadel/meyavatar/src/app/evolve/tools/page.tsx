import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";

export const metadata: Metadata = {
  title: "Tools",
  description: "Tools — the earth seat of MeyAvatar.",
  alternates: { canonical: "/evolve/tools" },
  robots: { index: false, follow: true },
};

/** The earth seat's tools shelf — blank until its stage lands. */
export default function EvolveToolsPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <SeatSlugHeader
            title="Tools"
            centerHref="/evolve"
            eyes={[
              { element: "abyss", label: "Evolve", href: "/evolve" },
              { element: "earth", label: "Tools", href: "/evolve/tools" },
            ]}
            prev={{ label: "Skills", href: "/evolve/skills" }}
            next={{ label: "Skills", href: "/evolve/skills" }}
          />
          <div>
            <p className="av-kicker">Earth seat</p>
            <h1 className="av-h1">Tools</h1>
          </div>
        </div>
      </section>
    </>
  );
}
