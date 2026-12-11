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

/** The council seat — full liquid democracy: Clause 32 quorums, SQL
 *  tallies incl. delegated weight, debate, delegations, decisions. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ issue?: string }>;
}) {
  const { issue } = await searchParams;
  const data = await getCouncilData();
  return (
    <>
      <CouncilSection data={data} selectedSlug={issue} />
      <DirectionTail spec={spec} />
    </>
  );
}
