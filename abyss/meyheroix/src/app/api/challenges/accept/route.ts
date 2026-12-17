import { NextResponse, type NextRequest } from "next/server";
import { notify, sessionHero, svc } from "@/lib/server-mutations";

/** POST /api/challenges/accept — start a challenge journey (idempotent). */
export async function POST(request: NextRequest) {
  const who = await sessionHero();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const challengeId = String(body.challenge_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(challengeId)) {
    return NextResponse.json({ error: "bad challenge_id" }, { status: 400 });
  }
  const sb = svc();
  const { data: challenge } = await sb
    .from("meyheroix_challenges")
    .select("id,title")
    .eq("id", challengeId)
    .maybeSingle();
  if (!challenge) return NextResponse.json({ error: "challenge not found" }, { status: 404 });
  const chal = challenge as { id: string; title: string };
  const { data: inserted, error } = await sb
    .from("meyheroix_challenge_progress")
    .upsert(
      { hero_id: who.hero.id, challenge_id: challengeId, status: "accepted" },
      { onConflict: "hero_id,challenge_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (inserted && inserted.length > 0) {
    await notify(
      who.hero.id,
      "challenge",
      `You accepted ${chal.title}`,
      "Objectives mint impact as you bank them. First one is waiting.",
      "challenge",
      challengeId,
    );
  }
  return NextResponse.json({ ok: true, challenge_id: challengeId });
}
