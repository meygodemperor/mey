import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import ToolsBoard from "@/components/ToolsBoard";
import { getBays, getMembers, getTools } from "@/lib/data";

export const metadata: Metadata = { title: "Bays & Tools" };

export default async function ToolsPage() {
  const [bays, tools, members] = await Promise.all([getBays(), getTools(), getMembers()]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Earth — the haven"
        title="Bays & Tools"
        description={
          <p>
            The tool library by bay. Borrow and return are real writes to the register —
            sign a tool out here and its shelf card stays “Out” for everyone, reloads included.
          </p>
        }
      />
      <ToolsBoard bays={bays} tools={tools} members={members} />
    </div>
  );
}
