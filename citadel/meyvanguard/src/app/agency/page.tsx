import type { Metadata } from "next";
import { AgencySection } from "@/components/LandingSections";
import DirectionTail from "@/components/DirectionTail";
import { ReportForm } from "@/components/ReportActions";
import { directionPage } from "@/lib/directions";
import { getAgencyData } from "@/lib/server-data";

const spec = directionPage("earth");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/agency" },
};

/** The agency seat — live service board (services, backs, fault
 *  reports with statuses), the report form, then doctrine + muster. */
export default async function Page() {
  const data = await getAgencyData();
  return (
    <>
      <AgencySection data={data} />
      <div className="mx-auto w-full max-w-5xl px-6 pb-4">
        <ReportForm services={data.services} signedIn={data.signedIn} />
      </div>
      <DirectionTail spec={spec} />
    </>
  );
}
