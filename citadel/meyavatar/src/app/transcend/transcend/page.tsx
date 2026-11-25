import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Transcend",
  description: "Transcend — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/transcend" },
  robots: { index: false, follow: true },
};

/** The sky eye's page — its mark form under the tagged eye. */
export default function TranscendTranscendPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="sky" />
    </>
  );
}
