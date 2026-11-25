import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";

export const metadata: Metadata = {
  title: "Citadel",
  description: "Citadel — the air seat of MeyAvatar.",
  alternates: { canonical: "/citadel" },
  robots: { index: false, follow: true },
};

/** The air seat — blank until its stage lands. */
export default function CitadelPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-kicker">Air seat</p>
          <h1 className="av-h1">Citadel</h1>
        </div>
      </section>
    </>
  );
}
