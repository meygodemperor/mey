import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Celebrate",
  description: "Celebrate — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/celebrate" },
  robots: { index: false, follow: true },
};

/** The shadow eye's page — its mark form under the tagged eye. */
export default function TranscendCelebratePage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="shadow" />
    </>
  );
}
