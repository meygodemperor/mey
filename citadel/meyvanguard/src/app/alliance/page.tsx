import type { Metadata } from "next";
import { AllianceSection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";

const spec = directionPage("water");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/alliance" },
};

/** The alliance seat — its landing board, expanded with the doctrine behind it. */
export default function Page() {
  return (
    <>
      <AllianceSection />
      <DirectionTail spec={spec} />
    </>
  );
}
