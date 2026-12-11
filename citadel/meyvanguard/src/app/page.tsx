import {
  AcademySection,
  AgencySection,
  AllianceSection,
  CallSection,
  CouncilSection,
  HeroSection,
  SwordSection,
} from "@/components/LandingSections";
import { getAcademyData, getAgencyData, getAllianceData, getCallData, getCouncilData } from "@/lib/server-data";

/**
 * The landing — the Sword page at home: hero, then the machine
 * (Vision + Mission, How it works 01–06, the main components), then
 * each direction's live board read from Supabase (agency services +
 * backs/reports, council issues + tallies, call squads + signups,
 * academy modules + progress).
 */
export default async function HomePage() {
  const [agency, council, alliance, call, academy] = await Promise.all([
    getAgencyData(),
    getCouncilData(),
    getAllianceData(),
    getCallData(),
    getAcademyData(),
  ]);
  return (
    <>
      <HeroSection />
      <SwordSection />
      <AgencySection data={agency} />
      <CouncilSection data={council} />
      <AllianceSection data={alliance} />
      <CallSection squads={call.squads} signedIn={call.signedIn} />
      <AcademySection data={academy} />
    </>
  );
}
