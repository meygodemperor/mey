import { NextResponse } from "next/server";
import { requireSeat, seatError } from "@/lib/seat";
import { fetchGdacsCandidates } from "@/lib/gdacs";

/**
 * POST /api/gdacs/sync — coordinator-triggered GDACS CAP pull.
 * Fetches the keyless feed (verified shape in lib/gdacs.ts), parses the
 * first 40 alerts, and inserts only NEW candidates (guid unique) as
 * pending. Nothing becomes a public incident here — acceptance is the
 * separate /api/gdacs/decide door.
 */
export async function POST() {
  const gate = await requireSeat(["coordinator"]);
  if ("error" in gate) return gate.error;
  const { client } = gate.ctx;

  let rows;
  try {
    rows = await fetchGdacsCandidates();
  } catch (e) {
    return seatError(e instanceof Error ? e.message : "GDACS feed unavailable", 502);
  }
  if (!rows.length) return seatError("GDACS feed parsed zero alerts", 502);

  const { data, error } = await client
    .from("meysaviour_gdacs_candidates")
    .upsert(rows, { onConflict: "guid", ignoreDuplicates: true })
    .select("id");
  if (error) return seatError(error.message, 400);
  return NextResponse.json({
    fetched: rows.length,
    inserted: data?.length ?? 0,
    synced_at: new Date().toISOString(),
  });
}
