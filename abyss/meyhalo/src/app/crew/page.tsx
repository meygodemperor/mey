import { MeyPageHeader } from "@meymatrix/ui";
import CrewGrid from "@/components/CrewGrid";

export const metadata = { title: "Crew" };

export default function CrewPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20">
      <MeyPageHeader
        kicker="Water · Crew"
        title="The crew, by station."
        description="Fourteen hands keep seven lamps. Keepers, lampwrights, signal runners, and relief hands — every one of them known by name at every station, which is rather the point of a watch."
      />
      <CrewGrid />
    </div>
  );
}
