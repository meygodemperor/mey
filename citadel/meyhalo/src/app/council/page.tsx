import { MeyPageHeader } from "@meymatrix/ui";
import CouncilBoard from "@/components/CouncilBoard";

export const metadata = { title: "Council" };

export default function CouncilPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20">
      <MeyPageHeader
        kicker="Sky · Council"
        title="Proposals before the watch."
        description="The Sky Council decides what the club spends, builds, and climbs for. Four proposals are open: a relight, a winter roster, a fog bell, and a junior watch. Read them like a keeper — then cast your rehearsal vote."
      />
      <CouncilBoard />
    </div>
  );
}
