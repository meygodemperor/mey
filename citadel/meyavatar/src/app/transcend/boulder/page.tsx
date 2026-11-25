import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Boulder",
  description: "Boulder — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/boulder" },
  robots: { index: false, follow: true },
};

/** The wheel eye's page — its mark form under the tagged eye. */
export default function TranscendBoulderPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="wheel" />
    </>
  );
}
