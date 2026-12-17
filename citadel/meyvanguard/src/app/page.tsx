import FrontDoor from "@/components/FrontDoor";
import { getAllianceData, getCouncilData, getHeroDirectory, getOpportunitiesData } from "@/lib/server-data";

/**
 * The front door (PLAN §7) — the loop in miniature with live previews.
 * Signed-out visitors see the work and the invitation; heroes land
 * one tap from their matters and Calls.
 */
export default async function HomePage() {
  const [council, opportunities, directory, alliance] = await Promise.all([
    getCouncilData(),
    getOpportunitiesData(),
    getHeroDirectory(),
    getAllianceData(),
  ]);
  const openMatters = council.issues
    .filter((i) => i.status === "open")
    .sort((a, b) => (a.closesAt ?? "").localeCompare(b.closesAt ?? "") || a.title.localeCompare(b.title))
    .slice(0, 3);
  const openOpps = opportunities.opportunities.filter((o) => o.status === "open" || o.status === "claimed").slice(0, 3);
  return (
    <FrontDoor
      signedIn={council.signedIn}
      heroesCount={directory.length}
      agenciesCount={alliance.agencies.filter((a) => a.status === "active").length}
      openMatters={openMatters}
      openOpportunities={openOpps}
      decisions={council.decisions}
    />
  );
}
