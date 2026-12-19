import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { Eyebrow } from "@/components/BoardBits";
import AssistantChat from "@/components/AssistantChat";
import { deriveAllSkills, scenarioStats, type AssistantContext } from "@/lib/matrix";

export const metadata = { title: "Mey assistant — MeyMatrix" };

export default async function AssistantPage() {
  const client = await createServerSupabaseClient();
  const { user, profile } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const context: AssistantContext = {
    displayName: profile.display_name,
    catalogue: board.catalogue,
    sessions: board.sessions,
    skills: deriveAllSkills(board.catalogue, board.sessions, board.assessments),
    stats: scenarioStats(board.sessions),
    importsCount: board.imports.filter((i) => i.status === "done").length,
  };
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-12">
      <section>
        <Eyebrow>Sky seat · the Mey assistant</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Ask the board</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Derived summaries over your own session rows — best runs, weakest skills, heart-rate
          drift. Computed by rules from your data, labelled as such, never invented.
        </p>
      </section>
      <AssistantChat context={context} />
    </div>
  );
}
