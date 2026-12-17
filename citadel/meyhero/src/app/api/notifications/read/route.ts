import { NextResponse, type NextRequest } from "next/server";
import { sessionHero, svc } from "@/lib/session";

/** Mark my notifications read: { id? } — one, or all of mine when omitted. */
export async function POST(request: NextRequest) {
  const session = await sessionHero();
  if (!session) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  let q = svc()
    .from("meyhero_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("hero_id", session.hero.id)
    .is("read_at", null);
  if (typeof body?.id === "string" && body.id) q = q.eq("id", body.id);
  const { error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
