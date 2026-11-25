import type { Metadata } from "next";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import EnlightenStage from "@/components/enlighten/EnlightenStage";

export const metadata: Metadata = {
  title: "Enlighten",
  description: "Enlighten — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten" },
  robots: { index: false, follow: true },
};

/** The sky seat — the journal shelf, no filler. */
export default function EnlightenPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <EnlightenStage />
      <MeyFABSection
        element="sun"
        items={[{ id: "new", label: "New entry", icon: "plus", color: "water", href: "/enlighten/new" }]}
      />
    </>
  );
}
