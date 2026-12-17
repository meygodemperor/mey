import { MeyCard } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadSeatBoard, requireSeat } from "@/lib/server-data";
import { Eyebrow } from "@/components/BoardBits";
import ImportBoard from "@/components/ImportBoard";

export const metadata = { title: "Session import — MeyMatrix" };

export default async function ImportPage() {
  const client = await createServerSupabaseClient();
  const { user, profile } = await requireSeat();
  const board = await loadSeatBoard(client, user.id);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-12">
      <section>
        <Eyebrow>Cross seat · session import</Eyebrow>
        <h1 className="mt-2 font-heading text-4xl font-bold uppercase">Imports</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          {profile.display_name}, hand over a headset or simulator export. It uploads to your
          private folder, the parse job reads it, and the rows land as sessions — skill levels
          and trends derive from them immediately.
        </p>
      </section>

      <ImportBoard imports={board.imports} />

      <MeyCard className="p-5">
        <h2 className="font-heading text-lg font-bold uppercase">What the parser reads</h2>
        <ul className="mt-2 list-disc pl-5 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          <li>
            <strong>Scenario</strong> — scenario, level, map or stage columns; names are
            slugified (<em>Night Route</em> → night-route).
          </li>
          <li>
            <strong>Score</strong> — a percentage 0–100. Anything outside that range is skipped
            with the reason printed, not clamped into a lie.
          </li>
          <li>
            <strong>Duration</strong> — seconds, or mm:ss / hh:mm:ss strings.
          </li>
          <li>
            <strong>Heart rate</strong> — bpm / heartrate columns, average and max when present.
          </li>
          <li>
            <strong>Attempts &amp; played-at</strong> — runs per session and the date it happened.
          </li>
        </ul>
        <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          JSON exports work too: an array of session objects (or NDJSON). Unrecognised columns
          are listed as ignored on the import ledger.
        </p>
      </MeyCard>
    </div>
  );
}
