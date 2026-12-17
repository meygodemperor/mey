import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/**
 * POST /api/acceptances/checks — objective progress (the offline
 * flush target; also sent live). checked=true upserts the check row,
 * false deletes it. Idempotent both ways: a retry lands the same state.
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to track quest progress" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    acceptance_id?: string;
    objective_id?: string;
    checked?: boolean;
  };
  const acceptanceId = body.acceptance_id ?? "";
  const objectiveId = body.objective_id ?? "";
  if (!acceptanceId || !objectiveId) {
    return NextResponse.json({ error: "acceptance_id and objective_id are required" }, { status: 400 });
  }
  const { data: acc } = await svc()
    .from("meyagency_acceptances")
    .select("id,hero_id,status")
    .eq("id", acceptanceId)
    .maybeSingle();
  if (!acc) return NextResponse.json({ error: "acceptance not found" }, { status: 404 });
  if (acc.hero_id !== me.profile.id) {
    return NextResponse.json({ error: "only the accepted hero tracks this quest" }, { status: 403 });
  }
  if (body.checked) {
    const { error } = await svc().from("meyagency_objective_checks").upsert(
      {
        acceptance_id: acceptanceId,
        objective_id: objectiveId,
        checked_by: me.profile.id,
      },
      { onConflict: "acceptance_id,objective_id" },
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    await svc()
      .from("meyagency_objective_checks")
      .delete()
      .eq("acceptance_id", acceptanceId)
      .eq("objective_id", objectiveId);
  }
  return NextResponse.json({ ok: true });
}
