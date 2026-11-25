import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Meditation",
  description: "Meditation — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/meditation" },
  robots: { index: false, follow: true },
};

/** The air eye's page — its mark form under the tagged eye. */
export default function TranscendMeditationPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="air" />
    </>
  );
}
