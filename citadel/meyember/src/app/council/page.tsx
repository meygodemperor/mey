import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import CouncilBoard from "@/components/CouncilBoard";
import { getMembers, getProposals, getVotes } from "@/lib/data";

export const metadata: Metadata = { title: "Council" };

export default async function CouncilPage() {
  const [proposals, votes, members] = await Promise.all([getProposals(), getVotes(), getMembers()]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Sky — the council"
        title="Council"
        description={
          <p>
            Proposals, argued properly and counted honestly. Every vote is a row in the
            register — cast one, change your mind, reload the page: the tally remembers.
          </p>
        }
      />
      <CouncilBoard proposals={proposals} votes={votes} members={members} />
    </div>
  );
}
