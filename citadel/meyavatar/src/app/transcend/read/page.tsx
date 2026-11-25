import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendRead from "@/components/transcend/TranscendRead";

export const metadata: Metadata = {
  title: "Read",
  description: "Read — log it on the Transcend board.",
  alternates: { canonical: "/transcend/read" },
  robots: { index: false, follow: true },
};

/** The water eye's page — its target, book log and config under tabs. */
export default function TranscendReadPage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendRead element="water" />
    </>
  );
}
