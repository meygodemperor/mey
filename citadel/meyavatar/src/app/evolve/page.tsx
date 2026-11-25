import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";

export const metadata: Metadata = {
  title: "Evolve",
  description: "Evolve — the earth seat of MeyAvatar.",
  alternates: { canonical: "/evolve" },
  robots: { index: false, follow: true },
};

/** The earth seat — blank until its stage lands. */
export default function EvolvePage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-kicker">Earth seat</p>
          <h1 className="av-h1">Evolve</h1>
        </div>
      </section>
    </>
  );
}
