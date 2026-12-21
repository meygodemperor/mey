import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Plan — Manifest",
  description: "Plan — manifest planning, the water seat of the manifest axial.",
  alternates: { canonical: "/manifest/plan" },
  robots: { index: false, follow: true },
};

/** Water seat — manifest planning: the non-recipe working home. */
export default function ManifestPlanPage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="water"
        stage="Plan"
        blurb="Manifest planning — everything on the manifest side that isn't a manifestation recipe belongs here. Nothing planned yet."
      />
    </>
  );
}
