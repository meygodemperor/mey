import type { Metadata } from "next";
import { AcademySection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";
import { getAcademyData } from "@/lib/server-data";

const spec = directionPage("fire");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/academy" },
};

/** The academy seat — six modules, sequential unlocks, persisted progress. */
export default async function Page() {
  const data = await getAcademyData();
  return (
    <>
      <AcademySection data={data} />
      <DirectionTail spec={spec} />
    </>
  );
}
