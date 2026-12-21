import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Build — Manifest",
  description: "Build — the earth seat of the manifest axial.",
  alternates: { canonical: "/manifest/build" },
  robots: { index: false, follow: true },
};

/** Earth seat — builds get made here. */
export default function ManifestBuildPage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="earth"
        stage="Build"
        blurb="Builds get made here. Nothing seated yet."
      />
    </>
  );
}
