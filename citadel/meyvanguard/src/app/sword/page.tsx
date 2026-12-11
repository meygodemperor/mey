import type { Metadata } from "next";
import { SwordSection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";

const spec = directionPage("abyss");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/sword" },
};

/** The sword seat — its landing board, expanded with the doctrine behind it. */
export default function Page() {
  return (
    <>
      <SwordSection />
      <DirectionTail spec={spec} />
    </>
  );
}
