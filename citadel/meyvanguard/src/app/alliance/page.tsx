import type { Metadata } from "next";
import { AllianceSection } from "@/components/LandingSections";
import AllianceForms from "@/components/AllianceForms";
import DirectionTail from "@/components/DirectionTail";
import { directionPage } from "@/lib/directions";
import { getAgencyData, getAllianceData } from "@/lib/server-data";

const spec = directionPage("water");

export const metadata: Metadata = {
  title: spec.title.replace(/^The /, ""),
  description: spec.intro,
  alternates: { canonical: "/alliance" },
};

/** The alliance seat — network diagram + directory rendered from
 *  agency/alliance rows, found-an-agency, private applications,
 *  pooled campaigns. */
export default async function Page() {
  const [data, agency] = await Promise.all([getAllianceData(), getAgencyData()]);
  return (
    <>
      <div style={{ paddingBottom: "1rem" }}>
        <AllianceSection data={data} />
      </div>
      <div className="mx-auto w-full max-w-5xl px-6 pb-4" style={{ "--dir-accent": "#0066ff" } as React.CSSProperties}>
        <AllianceForms data={data} wards={agency.wards} />
      </div>
      <DirectionTail spec={spec} />
    </>
  );
}
