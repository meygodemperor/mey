import { AboutSection } from "@/components/landing/AboutSection";
import { CommunitySection } from "@/components/landing/CommunitySection";
import { GatewayHero } from "@/components/landing/GatewayHero";
import { TwelveIndex } from "@/components/landing/TwelveIndex";
import { fetchEnterpriseStates } from "@/lib/status";
import type { SerializedStates } from "@/components/GatewayMandala";

/**
 * Home — the mandala first screen: the twelve-eye gateway with the
 * PROD | DEV toggle above it, then the claim, the twelve-name index
 * into the enterprise bands, and the community door.
 */
export default async function HomePage() {
  const states = await fetchEnterpriseStates();
  const serialized: SerializedStates = Object.fromEntries(
    [...states.entries()].map(([element, state]) => [
      element,
      { status: state.status, liveUrl: state.liveUrl },
    ]),
  );
  return (
    <>
      <GatewayHero states={serialized} />
      <AboutSection />
      <TwelveIndex basePath="/twelve" />
      <CommunitySection />
    </>
  );
}
