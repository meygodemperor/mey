import { NextResponse, type NextRequest } from "next/server";
import { sessionHero, svc } from "@/lib/server-mutations";

/** POST /api/notifications/read — mark mine (or all mine) read. */
export async function POST(request: NextRequest) {
  const who = await sessionHero();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }
  const sb = svc();
  let q = sb
    .from("meyheroix_notifications")
    .update({ is_read: true })
    .eq("hero_id", who.hero.id)
    .eq("is_read", false);
  const id = String(body.id ?? "");
  if (/^[0-9a-f-]{36}$/i.test(id)) q = q.eq("id", id);
  const { error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
