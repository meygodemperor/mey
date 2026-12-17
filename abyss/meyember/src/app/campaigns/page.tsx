import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import CampaignsBoard from "@/components/CampaignsBoard";
import { getCampaigns, getContributions, getMembers } from "@/lib/data";

export const metadata: Metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  const [campaigns, contributions, members] = await Promise.all([
    getCampaigns(),
    getContributions(),
    getMembers(),
  ]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Abyss — the deep fund"
        title="Campaigns"
        description={
          <p>
            Big repairs none of us fund alone. Chip in and watch the live ledger write
            your name in ink — contributions persist in the register, totals and all.
          </p>
        }
      />
      <CampaignsBoard campaigns={campaigns} contributions={contributions} members={members} />
    </div>
  );
}
