import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import { getAllProfiles, getLoadoutBoard } from "@/lib/server-data";
import { sessionProfile } from "@/lib/session";
import { FactoryTabs } from "@/components/seat/FactoryTabs";
import LoadoutPlanner from "@/components/factory/LoadoutPlanner";

export const metadata: Metadata = {
  title: "Loadout",
  description: "The MeyFoundry loadout planner — assign catalogue gear to a hero profile, worn, carried or stowed.",
  alternates: { canonical: "/loadout" },
  robots: { index: false, follow: true },
};

export default async function LoadoutPage() {
  const session = await sessionProfile();
  const [{ loadouts, items }, profiles] = await Promise.all([getLoadoutBoard(), getAllProfiles()]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-16 sm:pt-40">
      <FactoryTabs />
      <MeyPageHeader
        eye="air"
        kicker="air · loadout planner"
        title="Hero Loadouts"
        description={
          <p>
            Assign catalogue gear to a hero profile — worn, carried or stowed. The eye chain reads
            hero → loadout → slot; the forgemaster can kit anyone out, heroes kit themselves.
          </p>
        }
      />
      <LoadoutPlanner
        loadouts={loadouts}
        items={items}
        profiles={profiles}
        myProfileId={session?.profile.id ?? ""}
        myRole={session?.profile.role ?? "hero"}
      />
    </main>
  );
}
