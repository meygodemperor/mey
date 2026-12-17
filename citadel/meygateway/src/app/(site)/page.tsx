import { AboutSection } from "@/components/landing/AboutSection";
import { CommunitySection } from "@/components/landing/CommunitySection";
import { GatewayHero } from "@/components/landing/GatewayHero";
import { TwelveIndex } from "@/components/landing/TwelveIndex";

/**
 * Home — the awakening hero. The gate, the claim, the twelve-name
 * index into the enterprise bands, and the community door.
 */
export default function HomePage() {
  return (
    <>
      <GatewayHero />
      <AboutSection />
      <TwelveIndex basePath="/twelve" />
      <CommunitySection />
    </>
  );
}
