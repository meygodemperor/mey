"use client";

import { MeyInspiration } from "@meygod/core";
import { MILLGREY_CONFIG } from "@/lib/millgrey-config";
import MillgreyNav from "@/components/MillgreyNav";
import MillgreyBackground from "@/components/MillgreyBackground";
import {
  Contact,
  Enquiry,
  Faq,
  Gallery,
  Hero,
  Materials,
  Process,
  Reviews,
  Services,
} from "@/components/sections";

export default function MillGreyInspiration() {
  return (
    <MeyInspiration
      config={MILLGREY_CONFIG}
      background={<MillgreyBackground />}
      nav={({ brand }) => <MillgreyNav brand={brand} />}
      customizeHref="/customize"
      floatingCustomize={false}
      footer={() => (
        <footer className="relative z-10 border-t border-[var(--color-line)] px-6 py-12 text-center">
          <p className="text-sm text-[var(--color-text-muted)]">
            MillGrey Woodworks — custom furniture, kitchens, built-ins, decking. Est. 2023.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
            {["Bellville", "Durbanville", "Parow", "Brackenfell", "Kuils River"].map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
          <p className="mt-6 text-xs text-[var(--color-text-muted)]">
            © 2026 MillGrey Woodworks — Bellville · Cape Town. A frontend prototype; owner details to be confirmed.
          </p>
        </footer>
      )}
    >
      <Hero />
      <Services />
      <Process />
      <Gallery />
      <Materials />
      <Reviews />
      <Faq />
      <Enquiry />
      <Contact />
    </MeyInspiration>
  );
}
