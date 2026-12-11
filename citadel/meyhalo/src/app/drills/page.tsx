import { MeyPageHeader } from "@meymatrix/ui";
import DrillsTabs from "@/components/DrillsTabs";

export const metadata = { title: "Drills" };

export default function DrillsPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20">
      <MeyPageHeader
        kicker="Fire · Drills"
        title="Fire drills, kept warm."
        description="Training sessions in wick care, fog codes, semaphore, and the storm carry — marshalled, timed, and ended properly. Pick a panel: what's coming up, who's proved what, and what the season teaches in order."
      />
      <DrillsTabs />
    </div>
  );
}
