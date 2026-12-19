import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { ProgrammesTabs } from "@/components/SeatTabs";
import { ProgrammeStages } from "@/components/ProgrammeViews";
import { Eyebrow } from "@/components/BoardBits";

export const metadata = { title: "Programme stages — MeyMatrix" };

export default async function ProgrammeStagesPage() {
  const client = await createServerSupabaseClient();
  const { user } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <ProgrammesTabs />
      <section>
        <Eyebrow>Wheel seat · stages shelf</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Stage by stage</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Every stage shows your best scored run against its target. Below target? Run it
          again — failure costs nothing and attempts are how the trend is built.
        </p>
      </section>
      <ProgrammeStages catalogue={board.catalogue} sessions={board.sessions} />
    </div>
  );
}
