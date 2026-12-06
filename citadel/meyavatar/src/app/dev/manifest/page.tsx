import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import ManifestStage from "@/components/dev/manifest/ManifestStage";

export const metadata: Metadata = {
  title: "Dev — Manifest",
  description: "Dev bench for manifestations — isolated prototype.",
  alternates: { canonical: "/dev/manifest" },
  robots: { index: false, follow: false },
};

/** Dev bench — the isolated manifest prototype. */
export default function DevManifestPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-kicker">Dev lab</p>
          <h1 className="av-h1">Manifest bench</h1>
        </div>
      </section>
      <Suspense>
        <ManifestStage />
      </Suspense>
      <MeyFABSection
        element="sun"
        items={[{ id: "forge", label: "Forge manifestation", icon: "plus", color: "water", href: "/dev/manifest/forge" }]}
      />
    </>
  );
}
