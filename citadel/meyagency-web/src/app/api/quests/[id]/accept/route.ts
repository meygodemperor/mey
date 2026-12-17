import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/** POST /api/quests/:id/accept — a hero accepts an open quest. */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to accept a quest" }, { status: 401 });
  const { data: quest } = await svc()
    .from("meyagency_quests")
    .select("id,status,owner_id")
    .eq("id", id)
    .maybeSingle();
  if (!quest) return NextResponse.json({ error: "quest not found" }, { status: 404 });
  if (!["open", "in_play"].includes(quest.status)) {
    return NextResponse.json({ error: "quest is closed" }, { status: 409 });
  }
  if (quest.owner_id === me.profile.id) {
    return NextResponse.json({ error: "you own this quest — heroes run it, owners attest it" }, { status: 403 });
  }
  const { data, error } = await svc()
    .from("meyagency_acceptances")
    .insert({ quest_id: id, hero_id: me.profile.id, status: "active" })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "you already accepted this quest" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ acceptance: data });
}
