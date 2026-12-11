import type { Metadata } from "next";
import { CallSection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";
import { getCallData } from "@/lib/server-data";

const spec = directionPage("air");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/call" },
};

/** The call seat — the squad board with persisted signups and derived counts. */
export default async function Page() {
  const call = await getCallData();
  return (
    <>
      <CallSection squads={call.squads} signedIn={call.signedIn} />
      <DirectionTail spec={spec} />
    </>
  );
}
