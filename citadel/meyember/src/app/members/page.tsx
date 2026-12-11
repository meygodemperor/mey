import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import MembersBoard from "@/components/MembersBoard";
import { getBays, getMembers } from "@/lib/data";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage() {
  const [members, bays] = await Promise.all([getMembers(), getBays()]);
  const bayName = Object.fromEntries(bays.map((b) => [b.id, b.name]));

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Water — the syndicate"
        title="Members"
        description={
          <p>
            The directory, read live from the register. Search by name, trade or skill —
            then go and ask the right human before you borrow their favourite chisel.
          </p>
        }
      />
      <MembersBoard members={members} bayName={bayName} />
    </div>
  );
}
