import type { Metadata } from "next";
import { CouncilSection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";
import { getCouncilData } from "@/lib/server-data";

const spec = directionPage("sky");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/council" },
};

/** The council seat — real issues, persisted votes + delegations with derived tallies. */
export default async function Page() {
  const data = await getCouncilData();
  return (
    <>
      <CouncilSection data={data} />
      <DirectionTail spec={spec} />
    </>
  );
}
