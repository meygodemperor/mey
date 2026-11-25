import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Failure",
  description: "Failure — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/failure" },
  robots: { index: false, follow: true },
};

/** The abyss eye's page — its mark form under the tagged eye. */
export default function TranscendFailurePage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="abyss" />
    </>
  );
}
