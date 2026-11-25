import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";

export const metadata: Metadata = {
  title: "Manifest",
  description: "Manifest — the abyss seat of MeyAvatar.",
  alternates: { canonical: "/manifest" },
  robots: { index: false, follow: true },
};

/** The abyss seat — blank until its stage lands. */
export default function ManifestPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-kicker">Abyss seat</p>
          <h1 className="av-h1">Manifest</h1>
        </div>
      </section>
    </>
  );
}
