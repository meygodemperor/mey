import type { Metadata } from "next";
import { AllianceSection } from "@/components/LandingSections";
import AllianceForms from "@/components/AllianceForms";
import AllianceThreads from "@/components/AllianceThreads";
import { getAgencyData, getAllianceData } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Alliance",
  description: "Agencies together — how local agencies communicate and coordinate action with one another.",
  alternates: { canonical: "/alliance" },
};

/** The alliance seat (PLAN §7): agencies coordinating horizontally —
 *  network directory, pooled campaigns, comms threads, founding. */
export default async function Page() {
  const [data, agency] = await Promise.all([getAllianceData(), getAgencyData()]);
  return (
    <>
      <div style={{ paddingBottom: "1rem" }}>
        <AllianceSection data={data} />
      </div>
      <AllianceThreads data={data} />
      <div className="mx-auto w-full max-w-5xl px-6 pb-4 pt-6" style={{ "--dir-accent": "#0066ff" } as React.CSSProperties}>
        <AllianceForms data={data} wards={agency.wards} />
      </div>
    </>
  );
}
