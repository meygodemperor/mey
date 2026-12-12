import type { Metadata } from "next";
import { MeyActionButton, MeyPageChrome } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";

export const metadata: Metadata = {
  title: "Manifest",
  description: "Manifest — the abyss seat of MeyAvatar.",
  alternates: { canonical: "/manifest/manifest" },
  robots: { index: false, follow: true },
};

/** The abyss seat shelf — blank until its stage lands. */
export default function ManifestShelfPage() {
  return (
    <>
      <MeyPageChrome />
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <SeatSlugHeader
            title="Manifest"
            centerHref="/manifest"
            eyes={[
              { element: "abyss", label: "Manifest", href: "/manifest" },
              { element: "abyss", label: "Manifest", href: "/manifest/manifest" },
            ]}
          />
          <div>
            <p className="av-kicker">Abyss seat</p>
            <h1 className="av-h1">Manifest</h1>
            {process.env.NODE_ENV === "development" && (
              <p className="m-0 mt-4">
                <MeyActionButton
                  element="sun"
                  color="water"
                  icon="pencil"
                  label="Open dev bench"
                  text="Open dev bench"
                  href="/dev/manifest"
                />
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
