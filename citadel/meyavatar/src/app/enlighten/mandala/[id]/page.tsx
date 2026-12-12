import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import MandalaDetailStage from "@/components/enlighten/MandalaDetailStage";

export const metadata: Metadata = {
  title: "Mandala",
  description: "A mandala — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten/mandala" },
  robots: { index: false, follow: true },
};

/** One mandala — full-bleed stage: title over the seated eyes, words editable in place. */
export default async function MandalaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <MeyPageChrome fullBleed />
      <MandalaDetailStage id={id} />
    </>
  );
}
