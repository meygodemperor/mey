import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Optimise — Manifest",
  description: "Optimise — the sky seat of the manifest axial.",
  alternates: { canonical: "/manifest/optimise" },
  robots: { index: false, follow: true },
};

/** Sky seat — optimisation passes live here. */
export default function ManifestOptimisePage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="sky"
        stage="Optimise"
        blurb="Optimisation passes live here. Nothing seated yet."
      />
    </>
  );
}
