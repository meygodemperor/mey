import { ENTERPRISES } from "@/lib/enterprises";
import { AboutSection } from "./AboutSection";
import { CommunitySection } from "./CommunitySection";
import { EnterpriseSection } from "./EnterpriseSection";
import { FundSection } from "./FundSection";
import { GamingPCSection } from "./GamingPCSection";
import { GatewayHero } from "./GatewayHero";
import { TwelveIndex } from "./TwelveIndex";

/** The landing narrative: the claim, the fund, the twelve, the ask. */
export function Landing() {
  return (
    <>
      <GatewayHero />
      <AboutSection />
      <FundSection />
      <TwelveIndex />
      {ENTERPRISES.map((enterprise, index) => (
        <EnterpriseSection key={enterprise.element} enterprise={enterprise} index={index} />
      ))}
      <GamingPCSection />
      <CommunitySection />
    </>
  );
}

export default Landing;
