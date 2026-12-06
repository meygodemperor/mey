import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestForge from "@/components/dev/manifest/ManifestForge";

export const metadata: Metadata = {
  title: "Dev — Forge a Manifestation",
  description: "Forge a manifestation — isolated dev prototype.",
  alternates: { canonical: "/dev/manifest/forge" },
  robots: { index: false, follow: false },
};

/** Dev forge — new manifestations are built here. */
export default function DevForgeManifestationPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-kicker">Dev lab</p>
          <h1 className="av-h1">Forge a manifestation</h1>
          <ManifestForge />
        </div>
      </section>
    </>
  );
}
