import { NextResponse, type NextRequest } from "next/server";
import { mint, notify, retractMint, sessionHero, svc } from "@/lib/server-mutations";

/**
 * POST /api/objectives — tick/untick a challenge objective.
 * Ticking mints the objective's points to the hero; when the last objective
 * lands, the challenge completes: bonus points mint, the matching badge is
 * awarded, and a notification fires. Unticking below full retracts in
 * reverse order. All idempotent under outbox retries (unique guards).
 */
const BADGE_BY_CHALLENGE: Record<string, string> = {
  "coastal-guardian": "coastal-guardian",
  "grove-keeper": "grove-keeper",
  "night-watch": "night-watch",
};

export async function POST(request: NextRequest) {
  const who = await sessionHero();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const objectiveId = String(body.objective_id ?? "");
  const done = body.done === true;
  if (!/^[0-9a-f-]{36}$/i.test(objectiveId)) {
    return NextResponse.json({ error: "bad objective_id" }, { status: 400 });
  }
  const sb = svc();
  const { data: objective } = await sb
    .from("meyheroix_objectives")
    .select("id,challenge_id,title,points")
    .eq("id", objectiveId)
    .maybeSingle();
  if (!objective) return NextResponse.json({ error: "objective not found" }, { status: 404 });
  const obj = objective as { id: string; challenge_id: string; title: string; points: number };
  const { data: challenge } = await sb
    .from("meyheroix_challenges")
    .select("id,slug,title,bonus_points")
    .eq("id", obj.challenge_id)
    .maybeSingle();
  const chal = challenge as { id: string; slug: string; title: string; bonus_points: number } | null;
  const { data: progressRow } = await sb
    .from("meyheroix_challenge_progress")
    .select("id,status")
    .eq("hero_id", who.hero.id)
    .eq("challenge_id", obj.challenge_id)
    .maybeSingle();
  if (!progressRow) {
    return NextResponse.json({ error: "accept the challenge first" }, { status: 409 });
  }
  const progress = progressRow as { id: string; status: string };

  if (done) {
    await sb.from("meyheroix_objective_progress").upsert(
      { progress_id: progress.id, objective_id: objectiveId, hero_id: who.hero.id },
      { onConflict: "progress_id,objective_id", ignoreDuplicates: true },
    );
    await mint(who.hero.id, "objective_completed", obj.points, "objective", objectiveId, null, obj.title);
  } else {
    await sb
      .from("meyheroix_objective_progress")
      .delete()
      .eq("progress_id", progress.id)
      .eq("objective_id", objectiveId);
    await retractMint(who.hero.id, "objective_completed", "objective", objectiveId, null);
  }

  // Challenge completion state after this toggle.
  const { data: allObj } = await sb
    .from("meyheroix_objectives")
    .select("id")
    .eq("challenge_id", obj.challenge_id);
  const { data: doneRows } = await sb
    .from("meyheroix_objective_progress")
    .select("objective_id")
    .eq("progress_id", progress.id);
  const total = (allObj ?? []).length;
  const doneCount = (doneRows ?? []).length;
  const complete = total > 0 && doneCount >= total;

  if (chal && complete && progress.status !== "completed") {
    await sb
      .from("meyheroix_challenge_progress")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", progress.id);
    await mint(who.hero.id, "challenge_completed", chal.bonus_points, "challenge", chal.id, null, chal.title);
    const badgeSlug = BADGE_BY_CHALLENGE[chal.slug];
    if (badgeSlug) {
      const { data: badge } = await sb
        .from("meyheroix_badges")
        .select("id")
        .eq("slug", badgeSlug)
        .maybeSingle();
      if (badge) {
        await sb
          .from("meyheroix_hero_badges")
          .upsert({ hero_id: who.hero.id, badge_id: (badge as { id: string }).id }, { ignoreDuplicates: true });
      }
    }
    await notify(
      who.hero.id,
      "challenge",
      `${chal.title} complete — BOOM`,
      `Every objective banked. +${chal.bonus_points} bonus impact minted to your Hero Card.`,
      "challenge",
      chal.id,
    );
  } else if (chal && !complete && progress.status === "completed") {
    await sb
      .from("meyheroix_challenge_progress")
      .update({ status: "accepted", completed_at: null })
      .eq("id", progress.id);
    await retractMint(who.hero.id, "challenge_completed", "challenge", chal.id, null);
  }

  return NextResponse.json({
    ok: true,
    objective_id: objectiveId,
    done,
    done_count: doneCount,
    total,
    completed: complete,
  });
}
