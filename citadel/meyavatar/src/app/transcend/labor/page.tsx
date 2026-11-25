import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Labor",
  description: "Labor — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/labor" },
  robots: { index: false, follow: true },
};

/** The earth eye's page — its mark form under the tagged eye. */
export default function TranscendLaborPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="earth" />
    </>
  );
}
