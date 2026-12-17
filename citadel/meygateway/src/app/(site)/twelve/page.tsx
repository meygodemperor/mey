import type { Metadata } from "next";
import { ENTERPRISES } from "@/lib/enterprises";
import { fetchEnterpriseStates, stateFor } from "@/lib/status";
import { EnterpriseSection } from "@/components/landing/EnterpriseSection";
import { TwelveIndex } from "@/components/landing/TwelveIndex";
import { InterestForm } from "@/components/InterestForm";

export const metadata: Metadata = {
  title: "The Twelve",
  description:
    "Twelve superhero enterprises, one body: pitch, mission, vision, founding raise and Seeding Reward for every eye of the MeyGateway mandala.",
  alternates: { canonical: "/twelve" },
};

/**
 * The Twelve — every enterprise as a gateway seat: pitch, layer,
 * mission/vision, founding raise, Seeding Reward, and the live app
 * link where one is deployed (honest status from Supabase).
 */
export default async function TwelvePage() {
  const states = await fetchEnterpriseStates();
  return (
    <>
      <TwelveIndex />
      {ENTERPRISES.map((enterprise, index) => (
        <EnterpriseSection
          key={enterprise.element}
          enterprise={enterprise}
          index={index}
          state={stateFor(states, enterprise)}
        />
      ))}
      <section
        className="gw-section relative border-t border-gw-line"
        aria-labelledby="gw-twelve-interest-title"
      >
        <div className="gw-container">
          <div className="mx-auto max-w-[62ch] text-center">
            <p className="gw-kicker justify-center">Founding pool</p>
            <h2 id="gw-twelve-interest-title" className="gw-h2 mt-4">
              One pool. <em>All twelve.</em>
            </h2>
            <p className="mx-auto mt-4 max-w-[56ch] text-gw-dim">
              Register interest in the whole pool, or pick the eye that called you —
              it takes a minute and nothing is charged here.
            </p>
          </div>
          <div className="mt-10">
            <InterestForm />
          </div>
        </div>
      </section>
    </>
  );
}
