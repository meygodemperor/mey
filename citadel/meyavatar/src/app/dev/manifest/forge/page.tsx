import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ForgeBench from "@/components/dev/manifesting/ForgeBench";

export const metadata: Metadata = {
  title: "Dev — Forge a manifestation",
  description: "Forge an uncertain manifestation — isolated dev prototype.",
  alternates: { canonical: "/dev/manifest/forge" },
  robots: { index: false, follow: false },
};

/** The forge — slots in, bench strip preview, shelve as probe. */
export default function DevForgeCraftPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container">
          <ForgeBench />
        </div>
      </section>
    </>
  );
}
