import type { Metadata } from "next";
import { FundSection } from "@/components/landing/FundSection";
import { InterestForm } from "@/components/InterestForm";

export const metadata: Metadata = {
  title: "The Fund",
  description:
    "One founder pool, 12% of each of the twelve enterprises. How the pool works, the founding raises, and interest registration.",
  alternates: { canonical: "/fund" },
};

/**
 * The Fund — the pool explainer (01/02/03), the funding table derived
 * from the canonical enterprise data, and the interest signup.
 */
export default function FundPage() {
  return (
    <>
      <FundSection />
      <section
        className="gw-section relative border-t border-gw-line"
        aria-labelledby="gw-fund-interest-title"
      >
        <div className="gw-container">
          <div className="mx-auto max-w-[62ch] text-center">
            <p className="gw-kicker justify-center">Register interest</p>
            <h2 id="gw-fund-interest-title" className="gw-h2 mt-4">
              Put your name <em>on the list.</em>
            </h2>
            <p className="mx-auto mt-4 max-w-[56ch] text-gw-dim">
              Founders are reached in order as each enterprise registers its 12% to the
              pool. Registering interest costs nothing and charges nothing.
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
