import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ManifestDetailStage from "@/components/dev/manifest/ManifestDetailStage";

export const metadata: Metadata = {
  title: "Dev — Manifestation",
  description: "A manifestation's bench — isolated dev prototype.",
  alternates: { canonical: "/dev/manifest" },
  robots: { index: false, follow: false },
};

/** Dev detail — the vertical path of one manifestation. */
export default async function DevManifestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <MeyPageChrome />
      <ManifestDetailStage id={id} />
    </>
  );
}
