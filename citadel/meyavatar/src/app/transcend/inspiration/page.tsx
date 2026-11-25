import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendMark from "@/components/TranscendMark";

export const metadata: Metadata = {
  title: "Inspiration",
  description: "Inspiration — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/inspiration" },
  robots: { index: false, follow: true },
};

/** The lightning eye's page — its mark form under the tagged eye. */
export default function TranscendInspirationPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendMark element="lightning" />
    </>
  );
}
