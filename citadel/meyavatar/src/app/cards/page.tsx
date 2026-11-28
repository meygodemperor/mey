import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import CardsStage from "@/components/cards/CardsStage";

export const metadata: Metadata = {
  title: "Cards",
  description: "Cards — the shadow seat of MeyAvatar. The card editor.",
  alternates: { canonical: "/cards" },
  robots: { index: false, follow: true },
};

/** The shadow seat — the card editor: an app surface, not a page. */
export default function CardsPage() {
  return (
    <>
      {/* The editor owns the viewport box under the fixed nav: no page
          scroll, no footer clearance. */}
      <MeyPageChrome fullBleed />
      <div data-mey-editor-shell-page className="h-[calc(100dvh-8rem)] sm:h-[calc(100dvh-12rem)]">
        <CardsStage />
      </div>
    </>
  );
}
