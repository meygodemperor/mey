import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import { FactoryTabs } from "@/components/seat/FactoryTabs";

export const metadata: Metadata = {
  title: "Factory Shelves",
  description: "Pick a factory shelf — catalogue, workshop, materials, loadout or the 3D forge.",
  alternates: { canonical: "/shelves" },
};

/**
 * The selector page (Avatar seat ritual): the expanded mandala owns
 * the screen between the nav bars; picking an eye routes to that
 * shelf. The header rides above the stage (z-80) like Avatar's slug
 * header, so its links stay clickable where the stage box overlaps.
 */
export default function ShelvesPage() {
  return (
    <main data-factory-selector="" className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-16 sm:pt-40">
      <div className="relative z-[90]">
        <MeyPageHeader
          eye="earth"
          kicker="earth · haven · pick a shelf"
          title="Factory Shelves"
          description={
            <p>
              The mandala below is the shelf picker. Tap an eye — or use the axial row — to walk
              the factory floor.
            </p>
          }
        />
      </div>
      <FactoryTabs />
    </main>
  );
}
