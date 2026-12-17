import { NextResponse, type NextRequest } from "next/server";
import { toCsv, toJsonExport, type LedgerEntry } from "@meymatrix/ledger";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * Archive export (PLAN §8.10) — the public record, machine-readable.
 * GET /api/archive?format=json|csv — decisions as ledger entries
 * (hash-chained snapshots included in JSON).
 */
export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";
  const sb = await createServerSupabaseClient();
  const { data, error } = await sb
    .from("meyvanguard_decisions")
    .select("id, outcome, for_weight, against_weight, abstain_weight, participants, turnout_weight, quorum_met, reason, decided_at, snapshot_hash, prev_hash, scope_chain_key, snapshot, meyvanguard_issues(slug, title)")
    .order("decided_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const entries: LedgerEntry[] = (data ?? []).map((d) => {
    const iss = (d as unknown as { meyvanguard_issues?: { slug: string; title: string } | { slug: string; title: string }[] | null }).meyvanguard_issues;
    const i = Array.isArray(iss) ? iss[0] : iss;
    return {
      id: d.id,
      scope: "global",
      kind: d.outcome,
      label: i?.title ?? "Issue",
      refId: i?.slug ?? undefined,
      createdAtISO: d.decided_at,
      payload: {
        forWeight: d.for_weight,
        againstWeight: d.against_weight,
        abstainWeight: d.abstain_weight,
        participants: d.participants,
        turnoutWeight: d.turnout_weight,
        quorumMet: d.quorum_met,
        reason: d.reason,
        snapshot: d.snapshot ?? null,
      },
      prevHash: d.prev_hash ?? null,
      hash: d.snapshot_hash ?? undefined,
    };
  });

  if (format === "csv") {
    return new NextResponse(toCsv(entries), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="meyvanguard-archive.csv"',
      },
    });
  }
  return new NextResponse(toJsonExport(entries), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="meyvanguard-archive.json"',
    },
  });
}
