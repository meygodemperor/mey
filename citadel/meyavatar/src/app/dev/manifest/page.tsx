import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import BenchBoard from "@/components/dev/manifesting/BenchBoard";
import BenchErrorBoundary from "@/components/dev/manifesting/BenchErrorBoundary";

export const metadata: Metadata = {
  title: "Dev — Manifesting bench",
  description: "The manifesting bench — isolated dev prototype.",
  alternates: { canonical: "/dev/manifest" },
  robots: { index: false, follow: false },
};

/** The bench. Tabs and tiles, nothing else. */
export default function DevManifestationBenchPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <section className="av-section-tight">
        <div className="av-container">
          <BenchErrorBoundary>
            <Suspense>
              <BenchBoard />
            </Suspense>
          </BenchErrorBoundary>
        </div>
      </section>
      <MeyFABSection
        element="sun"
        items={[
          { id: "forge", label: "Forge a manifestation", icon: "plus", color: "water", href: "/dev/manifest/forge" },
        ]}
      />
    </>
  );
}
