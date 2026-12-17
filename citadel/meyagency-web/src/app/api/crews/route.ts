import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/** POST /api/crews { name, quest_id?, motto? } — muster a crew; caller captains + joins. */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to muster a crew" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    quest_id?: string | null;
    motto?: string;
  };
  const name = (body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "crew name is required" }, { status: 400 });
  const { data: crew, error } = await svc()
    .from("meyagency_crews")
    .insert({
      name: name.slice(0, 120),
      captain_id: me.profile.id,
      quest_id: body.quest_id || null,
      motto: (body.motto ?? "").trim().slice(0, 200),
    })
    .select("*")
    .single();
  if (error || !crew) {
    return NextResponse.json({ error: error?.message ?? "crew was not created" }, { status: 500 });
  }
  await svc().from("meyagency_crew_members").insert({
    crew_id: crew.id,
    profile_id: me.profile.id,
    role: "captain",
  });
  return NextResponse.json({ ok: true, crew });
}
