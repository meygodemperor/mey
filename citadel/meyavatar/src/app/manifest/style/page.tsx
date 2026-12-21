import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Style — Manifest",
  description: "Style — the fire seat of the manifest axial.",
  alternates: { canonical: "/manifest/style" },
  robots: { index: false, follow: true },
};

/** Fire seat — style work lives here. */
export default function ManifestStylePage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="fire"
        stage="Style"
        blurb="Style work lives here. Nothing seated yet."
      />
    </>
  );
}
