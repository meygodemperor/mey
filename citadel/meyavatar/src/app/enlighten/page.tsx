import type { Metadata } from "next";
import { MeyFABSection, MeyPageChrome } from "@meymatrix/ui";
import EnlightenStage from "@/components/enlighten/EnlightenStage";
import EnlightenTabs from "@/components/enlighten/EnlightenTabs";

export const metadata: Metadata = {
  title: "Enlighten",
  description: "Enlighten — the sky seat of MeyAvatar.",
  alternates: { canonical: "/enlighten" },
  robots: { index: false, follow: true },
};

/** The sky seat — journal and mandala shelves behind one tab strip. */
export default function EnlightenPage() {
  return (
    <>
      <MeyPageChrome fabs />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <EnlightenTabs />
          <EnlightenStage />
        </div>
      </section>
      <MeyFABSection
        element="sun"
        items={[{ id: "new", label: "New entry", icon: "plus", color: "water", href: "/enlighten/new" }]}
      />
    </>
  );
}
