import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import ManifestStage from "@/components/manifest/ManifestStage";

export const metadata: Metadata = {
  title: "Manifest",
  description: "Manifest — the abyss seat of MeyAvatar.",
  alternates: { canonical: "/manifest/manifest" },
  robots: { index: false, follow: true },
};

/** The abyss seat shelf — mock crafting recipes left, empty detail panel right. */
export default function ManifestShelfPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight" style={{ paddingBottom: 0 }}>
        <div className="grid gap-6 px-[clamp(1.15rem,4vw,3rem)]">
          <SeatSlugHeader
            title="Manifest"
            centerHref="/manifest"
            eyes={[
              { element: "abyss", label: "Manifest", href: "/manifest" },
              { element: "abyss", label: "Manifest", href: "/manifest/manifest" },
            ]}
          />
          <ManifestStage />
        </div>
      </section>
    </>
  );
}
