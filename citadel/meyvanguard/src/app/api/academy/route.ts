import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { evaluateBadges } from "@/lib/badges";
import { notify } from "@/lib/notify";

/**
 * Academy player mutations — server-graded:
 *  { moduleN, action: "start" }                        → enrol (sequential)
 *  { moduleN, action: "view-step", step }              → mark a step viewed
 *  { moduleN, action: "quiz", answers: {qid: index} }  → graded here with
 *    the service client (answers never leave the server); pass >=70%
 *    completes the module ONLY when every step was viewed. Revisit
 *    queue advances 1/3/7/16d on due re-passes. Track 100% mints a
 *    certificate file + verifiable code.
 */

const REVIEW_INTERVALS = [3, 7, 16]; // days after the initial +1d

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function certificateSvg(heroName: string, code: string, issued: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <rect width="1200" height="800" fill="#140309"/>
  <rect x="40" y="40" width="1120" height="720" fill="none" stroke="#ff0066" stroke-width="3"/>
  <rect x="60" y="60" width="1080" height="680" fill="none" stroke="#ffe600" stroke-width="1"/>
  <text x="600" y="200" text-anchor="middle" font-family="monospace" font-size="28" letter-spacing="8" fill="#ff8ab5">MEYVANGUARD ACADEMY</text>
  <text x="600" y="310" text-anchor="middle" font-family="monospace" font-size="64" font-weight="bold" fill="#fbe9ef">${escapeXml(heroName)}</text>
  <text x="600" y="390" text-anchor="middle" font-family="monospace" font-size="26" fill="#d9a7b8">completed the full track — oath sealed</text>
  <text x="600" y="520" text-anchor="middle" font-family="monospace" font-size="22" fill="#d9a7b8">Certificate</text>
  <text x="600" y="570" text-anchor="middle" font-family="monospace" font-size="40" letter-spacing="4" fill="#ffe600">${escapeXml(code)}</text>
  <text x="600" y="680" text-anchor="middle" font-family="monospace" font-size="20" fill="#d9a7b8">Issued ${escapeXml(issued)} · verify at meyvanguard.meyempire.com/verify?code=${escapeXml(code)}</text>
</svg>`;
}

async function sequentialGate(
  sb: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  heroId: string,
  mod: { id: string; sort_order: number },
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (mod.sort_order <= 1) return { ok: true };
  const { data: prev } = await sb
    .from("meyvanguard_modules")
    .select("id")
    .eq("sort_order", mod.sort_order - 1)
    .maybeSingle();
  if (!prev) return { ok: true };
  const { data: own } = await sb
    .from("meyvanguard_module_progress")
    .select("completed_at")
    .eq("hero_id", heroId)
    .eq("module_id", mod.id)
    .maybeSingle();
  if (own?.completed_at) return { ok: true };
  const { data: prevProgress } = await sb
    .from("meyvanguard_module_progress")
    .select("completed_at")
    .eq("hero_id", heroId)
    .eq("module_id", prev.id)
    .maybeSingle();
  if (!prevProgress?.completed_at) {
    return { ok: false, error: "Finish the previous module first — the path unlocks in order." };
  }
  return { ok: true };
}

export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const moduleN = typeof body?.moduleN === "string" ? body.moduleN : "";
  const action = body?.action;
  if (!moduleN || typeof action !== "string") {
    return NextResponse.json({ error: "Missing module or action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const { data: mod } = await sb
    .from("meyvanguard_modules")
    .select("id, n, title, sort_order")
    .eq("n", moduleN)
    .maybeSingle();
  if (!mod) return NextResponse.json({ error: "Unknown module." }, { status: 404 });

  const { data: row } = await sb
    .from("meyvanguard_module_progress")
    .select("*")
    .eq("hero_id", hero.heroId)
    .eq("module_id", mod.id)
    .maybeSingle();

  if (action === "start") {
    const gate = await sequentialGate(sb, hero.heroId, mod);
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 409 });
    if (!row) {
      const { error } = await sb.from("meyvanguard_module_progress").insert({
        hero_id: hero.heroId, module_id: mod.id, started_at: new Date().toISOString(),
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, state: row?.completed_at ? "done" : "active" });
  }

  if (action === "view-step") {
    const step = Number(body.step);
    if (!Number.isInteger(step) || step < 1) {
      return NextResponse.json({ error: "Unknown step." }, { status: 400 });
    }
    const gate = await sequentialGate(sb, hero.heroId, mod);
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 409 });
    const { data: stepRow } = await sb
      .from("meyvanguard_module_steps")
      .select("sort_order")
      .eq("module_id", mod.id)
      .eq("sort_order", step)
      .maybeSingle();
    if (!stepRow) return NextResponse.json({ error: "Unknown step." }, { status: 404 });
    const viewed: number[] = Array.isArray(row?.viewed_steps) ? (row.viewed_steps as number[]) : [];
    const next = viewed.includes(step) ? viewed : [...viewed, step].sort((a, b) => a - b);
    if (row) {
      const { error } = await sb.from("meyvanguard_module_progress").update({ viewed_steps: next }).eq("id", row.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    } else {
      const { error } = await sb.from("meyvanguard_module_progress").insert({
        hero_id: hero.heroId, module_id: mod.id, started_at: new Date().toISOString(), viewed_steps: next,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, viewedCount: next.length });
  }

  if (action === "quiz") {
    const answers = (body.answers ?? {}) as Record<string, unknown>;
    const gate = await sequentialGate(sb, hero.heroId, mod);
    if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 409 });
    const { data: steps } = await sb
      .from("meyvanguard_module_steps")
      .select("sort_order")
      .eq("module_id", mod.id);
    const totalSteps = steps?.length ?? 0;
    const viewed: number[] = Array.isArray(row?.viewed_steps) ? (row.viewed_steps as number[]) : [];
    if (totalSteps > 0 && viewed.length < totalSteps) {
      return NextResponse.json({ error: `View every step first — ${viewed.length}/${totalSteps} seen.` }, { status: 400 });
    }
    const admin = createServiceSupabaseClient();
    const { data: questions } = await sb
      .from("meyvanguard_quiz_questions")
      .select("id")
      .eq("module_id", mod.id);
    const qids = (questions ?? []).map((q) => q.id);
    if (qids.length === 0) return NextResponse.json({ error: "This module has no quiz yet." }, { status: 400 });
    const { data: answerRows } = await admin
      .from("meyvanguard_quiz_answers")
      .select("question_id, correct_index")
      .in("question_id", qids);
    const key = new Map<string, number>((answerRows ?? []).map((a) => [a.question_id, a.correct_index]));
    let correct = 0;
    for (const qid of qids) {
      const given = Number(answers[qid]);
      if (Number.isInteger(given) && key.get(qid) === given) correct += 1;
    }
    const pct = Math.round((correct / qids.length) * 100);
    const passed = pct >= 70;
    const now = new Date();
    const patch: Record<string, unknown> = {
      quiz_attempts: Number(row?.quiz_attempts ?? 0) + 1,
      quiz_best: Math.max(Number(row?.quiz_best ?? 0), pct),
      last_quiz_at: now.toISOString(),
    };
    let completedNow = false;
    let certificateCode: string | null = null;
    if (passed && !row?.completed_at) {
      patch.completed_at = now.toISOString();
      patch.next_review_at = new Date(now.getTime() + 24 * 3600 * 1000).toISOString();
      patch.review_stage = 0;
      completedNow = true;
    } else if (passed && row?.completed_at && row?.next_review_at && new Date(row.next_review_at as string).getTime() <= now.getTime()) {
      const stage = Number(row.review_stage ?? 0);
      if (stage < REVIEW_INTERVALS.length) {
        patch.review_stage = stage + 1;
        patch.next_review_at = new Date(now.getTime() + REVIEW_INTERVALS[stage] * 24 * 3600 * 1000).toISOString();
      } else {
        patch.review_stage = 4;
        patch.next_review_at = null;
      }
    }
    if (row) {
      const { error } = await sb.from("meyvanguard_module_progress").update(patch).eq("id", row.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    } else {
      const { error } = await sb.from("meyvanguard_module_progress").insert({
        hero_id: hero.heroId, module_id: mod.id, started_at: now.toISOString(), ...patch,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { data: mentors } = await sb.from("meyvanguard_heroes").select("id").eq("is_mentor", true);
    if (completedNow) {
      for (const m of mentors ?? []) {
        if (m.id !== hero.heroId) {
          await notify(m.id, "academy-complete", `${hero.displayName} completed “${mod.title}”.`, "/academy", hero.heroId);
        }
      }
      // Track certificate at 100%.
      const { data: allModules } = await sb.from("meyvanguard_modules").select("id");
      const { data: progress } = await sb
        .from("meyvanguard_module_progress")
        .select("module_id, completed_at")
        .eq("hero_id", hero.heroId);
      const done = new Set((progress ?? []).filter((p) => p.completed_at).map((p) => p.module_id));
      const totalMods = allModules?.length ?? 0;
      if (totalMods > 0 && done.size >= totalMods) {
        const { data: existing } = await sb
          .from("meyvanguard_certificates")
          .select("code")
          .eq("hero_id", hero.heroId)
          .maybeSingle();
        if (!existing) {
          certificateCode = `MV-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
          const issued = now.toISOString().slice(0, 10);
          const path = `${hero.userId}/${certificateCode}.svg`;
          const { error: uploadError } = await admin.storage
            .from("meyvanguard-certificates")
            .upload(path, certificateSvg(hero.displayName, certificateCode, issued), {
              contentType: "image/svg+xml",
              upsert: true,
            });
          if (!uploadError) {
            await admin.from("meyvanguard_certificates").insert({
              hero_id: hero.heroId,
              code: certificateCode,
              track: "MeyVanguard Academy — full track",
              file_path: path,
            });
            await notify(hero.heroId, "certificate", `Oath Sealed — certificate ${certificateCode} minted.`, "/academy", hero.heroId);
          } else {
            certificateCode = null;
          }
        } else {
          certificateCode = existing.code;
        }
      }
    } else if (!passed) {
      for (const m of mentors ?? []) {
        if (m.id !== hero.heroId) {
          await notify(m.id, "academy-quiz", `${hero.displayName} scored ${pct}% on “${mod.title}” — needs a hand.`, "/academy", hero.heroId);
        }
      }
    }
    await evaluateBadges(sb, hero.heroId);
    return NextResponse.json({ ok: true, pct, passed, completed: completedNow || !!row?.completed_at, certificateCode });
  }

  if (action === "complete") {
    return NextResponse.json({ error: "Modules complete through the quiz now — view the steps, answer, pass 70%." }, { status: 400 });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
