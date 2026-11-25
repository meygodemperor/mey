import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Trial",
  description: "Trial — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/trial" },
  robots: { index: false, follow: true },
};

/** The sun eye's page — its mark form under the tagged eye. */
export default function TranscendTrialPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="sun" />
    </>
  );
}
