import Link from "next/link";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { ProgrammesTabs } from "@/components/SeatTabs";
import { Eyebrow } from "@/components/BoardBits";

export const metadata = { title: "Programmes — MeyMatrix" };

/**
 * Selector page: the lightning mandala owns the screen (MeyAvatar
 * seat pattern). Content lives on the shelves the eyes route to —
 * rendering cards here would sit underneath the fixed mandala stage.
 */
export default async function ProgrammesPage() {
  const client = await createServerSupabaseClient();
  const { user, profile } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  const count = board.catalogue.programmes.length;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12">
      <ProgrammesTabs />
      <section>
        <Eyebrow>Wheel seat · programmes</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Training programmes</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          {count} authored programmes with stages, targets and scenarios. {profile.display_name},
          pick an eye above — <strong>Library</strong> (shadow) to enrol,{" "}
          <strong>Stages</strong> (wheel) to see what your runs have cleared.
        </p>
        <p className="mt-3 flex flex-wrap gap-4 text-sm">
          <Link href="/programmes/library" className="underline underline-offset-4">
            Programme library →
          </Link>
          <Link href="/programmes/stages" className="underline underline-offset-4">
            Stage progress →
          </Link>
        </p>
      </section>
    </div>
  );
}
