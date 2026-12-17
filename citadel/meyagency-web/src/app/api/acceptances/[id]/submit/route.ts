import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/** POST /api/acceptances/:id/submit — participant submits proof for attestation. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to submit proof" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { progress_note?: string };
  const { data: acc } = await svc()
    .from("meyagency_acceptances")
    .select("id,hero_id,status")
    .eq("id", id)
    .maybeSingle();
  if (!acc) return NextResponse.json({ error: "acceptance not found" }, { status: 404 });
  if (acc.hero_id !== me.profile.id) {
    return NextResponse.json({ error: "only the accepted hero submits proof" }, { status: 403 });
  }
  if (acc.status === "completed") {
    return NextResponse.json({ ok: true, status: acc.status });
  }
  const { data, error } = await svc()
    .from("meyagency_acceptances")
    .update({
      status: "submitted",
      submitted_at: new Date().toISOString(),
      progress_note: (body.progress_note ?? "").trim().slice(0, 1000),
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "submit failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, acceptance: data });
}
