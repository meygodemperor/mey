import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import ForgeBench from "@/components/dev/manifesting/ForgeBench";

export const metadata: Metadata = {
  title: "Dev — Forge a manifestation",
  description: "Forge an uncertain manifestation — isolated dev prototype.",
  alternates: { canonical: "/dev/manifest/forge" },
  robots: { index: false, follow: false },
};

/** The forge — centered card on desktop, top-of-page on phones. */
export default function DevForgeCraftPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="sm:grid sm:min-h-dvh sm:place-items-center px-4 pt-10 sm:py-24 pb-28">
        <div className="w-full max-w-md mx-auto">
          <ForgeBench />
        </div>
      </section>
    </>
  );
}
