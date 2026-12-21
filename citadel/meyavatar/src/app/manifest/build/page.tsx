import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Manifest",
  description: "Manifest — the earth seat of the manifest axial.",
  alternates: { canonical: "/manifest/build" },
  robots: { index: false, follow: true },
};

/** Earth seat — manifests get made here. */
export default function ManifestBuildPage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="earth"
        stage="Manifest"
        slug="build"
        blurb="Manifests get made here. Nothing seated yet."
      />
    </>
  );
}
