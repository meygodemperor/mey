import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import MandalaStage from "@/components/enlighten/MandalaStage";

export const metadata: Metadata = {
  title: "Mandala",
  description: "Mandala — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten/mandala" },
  robots: { index: false, follow: true },
};

/** The mandala shelf — the axial/way mandalas behind the Enlighten tab strip. */
export default function MandalaPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <MandalaStage />
    </>
  );
}
