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

/** The academy seat — a working course player: steps, server-graded
 *  quizzes, sequential unlocks, spaced revisits, certificates. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ module?: string; review?: string }>;
}) {
  const { module: moduleParam, review } = await searchParams;
  const data = await getAcademyData();
  const initialModuleN = moduleParam ?? (review === "due" ? data.reviewsDue[0]?.n : undefined);
  return (
    <>
      <AcademySection data={data} initialModuleN={initialModuleN} />
      <DirectionTail spec={spec} />
    </>
  );
}
