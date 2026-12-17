import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/** POST /api/crews/:id/join — join a crew (idempotent). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to join a crew" }, { status: 401 });
  const { error } = await svc().from("meyagency_crew_members").insert({
    crew_id: id,
    profile_id: me.profile.id,
    role: "member",
  });
  if (error && error.code !== "23505") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
