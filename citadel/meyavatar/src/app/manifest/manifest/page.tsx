import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { manifestStageNeighbors } from "@/components/seat/SeatTabs";
import ManifestStage from "@/components/manifest/ManifestStage";

export const metadata: Metadata = {
  title: "Manifest",
  description: "Manifest — the earth seat of MeyAvatar.",
  alternates: { canonical: "/manifest/manifest" },
  robots: { index: false, follow: true },
};

/** The Tools shelf (abyss seat of the manifest axial) — mock crafting recipes left, empty detail panel right. */
export default function ManifestShelfPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight" style={{ paddingBottom: 0 }}>
        <div className="grid gap-6 px-[clamp(1.15rem,4vw,3rem)]">
          <SeatSlugHeader
            title="Manifest"
            centerHref="/manifest"
            {...manifestStageNeighbors("/manifest/manifest")}
            eyes={[
              { element: "earth", label: "Manifest", href: "/manifest" },
              { element: "abyss", label: "Tools", href: "/manifest/manifest" },
            ]}
          />
          <ManifestStage />
        </div>
      </section>
    </>
  );
}
