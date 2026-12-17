import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { ProgrammesTabs } from "@/components/SeatTabs";
import { ProgrammeLibrary } from "@/components/ProgrammeViews";
import { Eyebrow } from "@/components/BoardBits";

export const metadata = { title: "Programmes — MeyMatrix" };

/** Selector page: the lightning mandala opens here; pick a shelf. */
export default async function ProgrammesPage() {
  const client = await createServerSupabaseClient();
  const { user, profile } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <ProgrammesTabs />
      <section>
        <Eyebrow>Wheel seat · programmes</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Training programmes</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Authored programmes with stages, targets and scenarios. {profile.display_name}, pick a
          shelf above — the library to enrol, the stages to see what your runs have cleared.
        </p>
      </section>
      <ProgrammeLibrary catalogue={board.catalogue} enrolments={board.enrolments} />
    </div>
  );
}
