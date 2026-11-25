import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Help",
  description: "Help — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/help" },
  robots: { index: false, follow: true },
};

/** The tree eye's page — its mark form under the tagged eye. */
export default function TranscendHelpPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="tree" />
    </>
  );
}
