import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import TranscendExercise from "@/components/transcend/TranscendExercise";

export const metadata: Metadata = {
  title: "Exercise",
  description: "Exercise — mark it on the Transcend board.",
  alternates: { canonical: "/transcend/exercise" },
  robots: { index: false, follow: true },
};

/** The fire eye's page — its mark form under the tagged eye. */
export default function TranscendExercisePage() {
  return (
    <>
      <MeyPageChrome />
      <TranscendExercise element="fire" />
    </>
  );
}
