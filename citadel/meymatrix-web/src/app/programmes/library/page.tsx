import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { ProgrammesTabs } from "@/components/SeatTabs";
import { ProgrammeLibrary } from "@/components/ProgrammeViews";
import { Eyebrow } from "@/components/BoardBits";

export const metadata = { title: "Programme library — MeyMatrix" };

export default async function ProgrammeLibraryPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <ProgrammesTabs />
      <section>
        <Eyebrow>Wheel seat · library shelf</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">The library</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Enrolment starts you at stage one. Clearing a stage is derived from your best scored
          run in its scenario — imported or logged, either counts.
        </p>
      </section>
      <ProgrammeLibrary catalogue={board.catalogue} enrolments={board.enrolments} />
    </div>
  );
}
