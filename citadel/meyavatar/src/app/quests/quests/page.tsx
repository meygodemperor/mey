import type { Metadata } from "next";
import { MeyActionButton, MeyPageChrome } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";

export const metadata: Metadata = {
  title: "Quests",
  description: "Quests — the water seat of MeyAvatar.",
  alternates: { canonical: "/quests/quests" },
  robots: { index: false, follow: true },
};

/** The water seat shelf — blank until its stage lands. The bench lives in the dev lab for now. */
export default function QuestsShelfPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <SeatSlugHeader
            title="Quests"
            centerHref="/quests"
            eyes={[
              { element: "water", label: "Quests", href: "/quests" },
              { element: "water", label: "Quests", href: "/quests/quests" },
            ]}
          />
          <div>
            <p className="av-kicker">Water seat</p>
            <h1 className="av-h1">Quests</h1>
            {process.env.NODE_ENV === "development" && (
              <p className="m-0 mt-4">
                <MeyActionButton
                  element="sun"
                  color="water"
                  icon="pencil"
                  label="Open dev bench"
                  text="Open dev bench"
                  href="/dev/quests"
                />
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
