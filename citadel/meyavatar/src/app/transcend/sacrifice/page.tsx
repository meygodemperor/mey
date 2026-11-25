import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Sacrifice",
  description: "Sacrifice — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/sacrifice" },
  robots: { index: false, follow: true },
};

/** The cross eye's page — its mark form under the tagged eye. */
export default function TranscendSacrificePage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="cross" />
    </>
  );
}
