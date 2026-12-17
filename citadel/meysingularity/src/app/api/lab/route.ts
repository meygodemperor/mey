import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionProfile } from "@/lib/session";
import { VIRTUE_SLUGS } from "@/lib/site";
import type { LinkKind } from "@/lib/board-types";
import { nextVersion } from "@/lib/lab-math";
import { loadCharter } from "@/lib/server-data";

/**
 * Lab mutations — every write lands here so authorship is stamped
 * server-side from the session profile, never trusted from the client:
 *   { action: "experiment:create", title, hypothesis?, protocol?, status? }
 *   { action: "run:add", experimentId, runNote?, result?, outcome? }   (append-only)
 *   { action: "eval-set:create", title, description? }
 *   { action: "eval-question:create", evalSetId, prompt, criterion?, scaleMax? }
 *   { action: "eval-score:add", evalSetId, questionId, score, round, note? }  (attributed)
 *   { action: "journal:add", sessionTitle?, speaker, body, virtueTags?, charterRef? }
 *   { action: "charter-doc:create", slug, title }
 *   { action: "charter-revision:add", charterId, title, body, changeNote? }  (next version derived)
 *   { action: "link:add", fromKind, fromId, toKind, toId, note? }
 *   { action: "link:delete", id }
 *   { action: "finding:create", title, summary?, body? }
 *   { action: "finding:update", id, title?, summary?, body? }
 *   { action: "finding:toggle-publish", id }
 */

const LINK_KINDS: LinkKind[] = ["experiment", "eval", "charter", "journal", "finding"];

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  const profile = await sessionProfile();
  if (!profile) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();
  const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

  if (body.action === "experiment:create") {
    const title = str(body.title, 200);
    if (title.length < 3) return fail("Name the experiment — three characters at least.");
    const status = ["draft", "running", "complete", "archived"].includes(String(body.status))
      ? String(body.status)
      : "draft";
    const { error } = await sb.from("meysingularity_experiments").insert({
      title,
      hypothesis: str(body.hypothesis, 2000),
      protocol: str(body.protocol, 4000),
      status,
      created_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "run:add") {
    const experimentId = str(body.experimentId, 64);
    const runNote = str(body.runNote, 2000);
    const result = str(body.result, 4000);
    if (!experimentId) return fail("Pick the experiment this run belongs to.");
    if (!runNote && !result) return fail("Write what ran and what came back.");
    const outcome = ["met", "missed", "inconclusive"].includes(String(body.outcome))
      ? String(body.outcome)
      : null;
    const { error } = await sb.from("meysingularity_experiment_runs").insert({
      experiment_id: experimentId,
      run_note: runNote,
      result,
      outcome,
      recorded_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "eval-set:create") {
    const title = str(body.title, 200);
    if (title.length < 3) return fail("Name the eval set — three characters at least.");
    const { error } = await sb.from("meysingularity_eval_sets").insert({
      title,
      description: str(body.description, 2000),
      created_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "eval-question:create") {
    const evalSetId = str(body.evalSetId, 64);
    const prompt = str(body.prompt, 1000);
    if (!evalSetId || prompt.length < 5) return fail("Pick a set and write the question.");
    const scaleMax = Math.min(10, Math.max(1, Math.trunc(Number(body.scaleMax) || 5)));
    const { error } = await sb.from("meysingularity_eval_questions").insert({
      eval_set_id: evalSetId,
      prompt,
      criterion: str(body.criterion, 1000),
      scale_max: scaleMax,
      position: Math.trunc(Number(body.position) || 0),
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "eval-score:add") {
    const evalSetId = str(body.evalSetId, 64);
    const questionId = str(body.questionId, 64);
    const score = Number(body.score);
    const round = Math.trunc(Number(body.round) || 1);
    if (!evalSetId || !questionId) return fail("Pick the set and the question.");
    if (!Number.isFinite(score) || score < 0) return fail("Score must be a number the researcher recorded.");
    if (round < 1) return fail("Round starts at 1.");
    const { error } = await sb.from("meysingularity_eval_scores").insert({
      eval_set_id: evalSetId,
      question_id: questionId,
      score,
      round,
      note: str(body.note, 1000),
      scored_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true, attributedTo: profile.displayName });
  }

  if (body.action === "journal:add") {
    const speaker = body.speaker === "assistant" ? "assistant" : body.speaker === "user" ? "user" : null;
    const text = str(body.body, 6000);
    if (!speaker) return fail("Pick who spoke: user or assistant.");
    if (text.length < 2) return fail("Record the turn text — two characters at least.");
    const tags = Array.isArray(body.virtueTags)
      ? (body.virtueTags as unknown[])
          .map((t) => String(t).trim().toLowerCase())
          .filter((t) => (VIRTUE_SLUGS as string[]).includes(t))
          .filter((t, i, a) => a.indexOf(t) === i)
          .slice(0, 5)
      : [];
    const { error } = await sb.from("meysingularity_journal_turns").insert({
      session_title: str(body.sessionTitle, 300),
      speaker,
      body: text,
      virtue_tags: tags,
      charter_ref: str(body.charterRef, 200),
      recorded_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "charter-doc:create") {
    const slug = str(body.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    const title = str(body.title, 200);
    if (slug.length < 3 || title.length < 3) return fail("Give the document a slug and a title.");
    const { error } = await sb.from("meysingularity_charter_docs").insert({
      slug,
      title,
      created_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "charter-revision:add") {
    const charterId = str(body.charterId, 64);
    const title = str(body.title, 200);
    const text = str(body.body, 20000);
    if (!charterId || title.length < 3) return fail("Pick the document and title the revision.");
    if (text.length < 10) return fail("Write the revision body — ten characters at least.");
    const docs = await loadCharter();
    const doc = docs.find((d) => d.id === charterId);
    if (!doc) return fail("Unknown charter document.", 404);
    const { error } = await sb.from("meysingularity_charter_revisions").insert({
      charter_id: charterId,
      version: nextVersion(doc.revisions),
      title,
      body: text,
      change_note: str(body.changeNote, 1000),
      authored_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "link:add") {
    const fromKind = str(body.fromKind, 20) as LinkKind;
    const toKind = str(body.toKind, 20) as LinkKind;
    const fromId = str(body.fromId, 64);
    const toId = str(body.toId, 64);
    if (!LINK_KINDS.includes(fromKind) || !LINK_KINDS.includes(toKind)) return fail("Pick both ends of the link.");
    if (!fromId || !toId || fromId === toId) return fail("A link needs two different records.");
    const { error } = await sb.from("meysingularity_research_links").insert({
      from_kind: fromKind,
      from_id: fromId,
      to_kind: toKind,
      to_id: toId,
      note: str(body.note, 1000),
      created_by: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "link:delete") {
    const id = str(body.id, 64);
    if (!id) return fail("Missing link id.");
    const { error } = await sb
      .from("meysingularity_research_links")
      .delete()
      .eq("id", id)
      .eq("created_by", profile.profileId);
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "finding:create") {
    const title = str(body.title, 200);
    if (title.length < 3) return fail("Title the finding — three characters at least.");
    const { error } = await sb.from("meysingularity_findings").insert({
      title,
      summary: str(body.summary, 2000),
      body: str(body.body, 12000),
      published: false,
      author_id: profile.profileId,
    });
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "finding:update") {
    const id = str(body.id, 64);
    if (!id) return fail("Missing finding id.");
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.title === "string") patch.title = str(body.title, 200);
    if (typeof body.summary === "string") patch.summary = str(body.summary, 2000);
    if (typeof body.body === "string") patch.body = str(body.body, 12000);
    const { error } = await sb
      .from("meysingularity_findings")
      .update(patch)
      .eq("id", id)
      .eq("author_id", profile.profileId);
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "finding:toggle-publish") {
    const id = str(body.id, 64);
    if (!id) return fail("Missing finding id.");
    const { data: row } = await sb
      .from("meysingularity_findings")
      .select("published")
      .eq("id", id)
      .eq("author_id", profile.profileId)
      .maybeSingle();
    if (!row) return fail("Finding not found (only its author can publish it).", 404);
    const next = !row.published;
    const { error } = await sb
      .from("meysingularity_findings")
      .update({
        published: next,
        published_at: next ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("author_id", profile.profileId);
    if (error) return fail(error.message, 500);
    return NextResponse.json({ ok: true, published: next });
  }

  return fail("Unknown action.");
}
