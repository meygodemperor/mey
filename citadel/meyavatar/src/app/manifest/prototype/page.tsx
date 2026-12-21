import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestStagePlaceholder from "@/components/manifest/ManifestStagePlaceholder";

export const metadata: Metadata = {
  title: "Prototype — Manifest",
  description: "Prototype — the sun seat of the manifest axial.",
  alternates: { canonical: "/manifest/prototype" },
  robots: { index: false, follow: true },
};

/** Sun seat — first working versions get prototyped here. */
export default function ManifestPrototypePage() {
  return (
    <>
      <MeyPageChrome />
      <ManifestStagePlaceholder
        element="sun"
        stage="Prototype"
        blurb="The first working version gets prototyped here. Nothing seated yet."
      />
    </>
  );
}
