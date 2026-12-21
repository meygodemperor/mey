import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Debug — Manifest",
  description: "Debug — the air seat of the manifest axial.",
  alternates: { canonical: "/manifest/debug" },
  robots: { index: false, follow: true },
};

/** Air seat — debugging lives here. */
export default function ManifestDebugPage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="air"
        stage="Debug"
        blurb="Debugging lives here. Nothing seated yet."
      />
    </>
  );
}
