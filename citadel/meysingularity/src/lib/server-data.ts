import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import {
  currentVersion,
  roundMeans,
} from "./lab-math";
import type {
  CharterDocLine,
  EvalSetLine,
  ExperimentLine,
  FindingLine,
  JournalTurnLine,
  LabSummary,
  LinkKind,
  ProfileLine,
  ResearchLinkLine,
} from "./board-types";

/**
 * Board reads — every number derives from attributed Supabase rows at
 * request time (round means from scores, current charter version from
 * revisions, counts from rows). Signed-out landing reads only
 * published findings (RLS enforces); the seat pages sit behind the
 * proxy gate and resolve real lab profiles.
 */

type Sb = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function profileNames(sb: Sb): Promise<Map<string, string>> {
  const { data } = await sb.from("meysingularity_profiles").select("id, display_name, role");
  const map = new Map<string, string>();
  for (const r of data ?? []) map.set(r.id as string, (r.display_name as string) || "Researcher");
  return map;
}

function nameOf(map: Map<string, string>, id: string): string {
  return map.get(id) ?? "Researcher";
}

export async function loadProfiles(): Promise<ProfileLine[]> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb
    .from("meysingularity_profiles")
    .select("id, role, display_name")
    .order("display_name");
  return (data ?? []).map((r) => ({
    id: r.id as string,
    role: r.role as ProfileLine["role"],
    displayName: (r.display_name as string) || "Researcher",
  }));
}

export async function loadExperiments(): Promise<ExperimentLine[]> {
  const sb = await createServerSupabaseClient();
  const names = await profileNames(sb);
  const { data: exps } = await sb
    .from("meysingularity_experiments")
    .select("id, title, hypothesis, protocol, status, created_by, created_at")
    .order("created_at", { ascending: false });
  const { data: runs } = await sb
    .from("meysingularity_experiment_runs")
    .select("id, experiment_id, run_note, result, outcome, recorded_by, recorded_at")
    .order("recorded_at", { ascending: true });
  const runsByExp = new Map<string, ExperimentLine["runs"]>();
  for (const r of runs ?? []) {
    const key = r.experiment_id as string;
    const list = runsByExp.get(key) ?? [];
    list.push({
      id: r.id as string,
      runNote: (r.run_note as string) ?? "",
      result: (r.result as string) ?? "",
      outcome: r.outcome as ExperimentLine["runs"][number]["outcome"],
      recordedBy: r.recorded_by as string,
      recordedByName: nameOf(names, r.recorded_by as string),
      recordedAt: r.recorded_at as string,
    });
    runsByExp.set(key, list);
  }
  return (exps ?? []).map((e) => ({
    id: e.id as string,
    title: e.title as string,
    hypothesis: (e.hypothesis as string) ?? "",
    protocol: (e.protocol as string) ?? "",
    status: e.status as ExperimentLine["status"],
    createdBy: e.created_by as string,
    createdByName: nameOf(names, e.created_by as string),
    createdAt: e.created_at as string,
    runs: runsByExp.get(e.id as string) ?? [],
  }));
}

export async function loadEvalSets(): Promise<EvalSetLine[]> {
  const sb = await createServerSupabaseClient();
  const names = await profileNames(sb);
  const { data: sets } = await sb
    .from("meysingularity_eval_sets")
    .select("id, title, description, created_by, created_at")
    .order("created_at", { ascending: false });
  const { data: questions } = await sb
    .from("meysingularity_eval_questions")
    .select("id, eval_set_id, prompt, criterion, scale_max, position")
    .order("position", { ascending: true });
  const { data: scores } = await sb
    .from("meysingularity_eval_scores")
    .select("id, eval_set_id, question_id, score, round, note, scored_by, scored_at")
    .order("scored_at", { ascending: true });

  return (sets ?? []).map((s) => {
    const setScores = (scores ?? [])
      .filter((sc) => sc.eval_set_id === s.id)
      .map((sc) => ({
        id: sc.id as string,
        questionId: sc.question_id as string,
        score: Number(sc.score),
        round: sc.round as number,
        note: (sc.note as string) ?? "",
        scoredBy: sc.scored_by as string,
        scoredByName: nameOf(names, sc.scored_by as string),
        scoredAt: sc.scored_at as string,
      }));
    return {
      id: s.id as string,
      title: s.title as string,
      description: (s.description as string) ?? "",
      createdByName: nameOf(names, s.created_by as string),
      createdAt: s.created_at as string,
      questions: (questions ?? [])
        .filter((q) => q.eval_set_id === s.id)
        .map((q) => ({
          id: q.id as string,
          prompt: q.prompt as string,
          criterion: (q.criterion as string) ?? "",
          scaleMax: q.scale_max as number,
          position: q.position as number,
        })),
      scores: setScores,
      trend: roundMeans(setScores),
    };
  });
}

export async function loadJournal(tag?: string): Promise<JournalTurnLine[]> {
  const sb = await createServerSupabaseClient();
  const names = await profileNames(sb);
  let query = sb
    .from("meysingularity_journal_turns")
    .select("id, session_title, speaker, body, virtue_tags, charter_ref, recorded_by, recorded_at")
    .order("recorded_at", { ascending: false })
    .limit(60);
  if (tag) query = query.contains("virtue_tags", [tag]);
  const { data } = await query;
  return (data ?? []).map((t) => ({
    id: t.id as string,
    sessionTitle: (t.session_title as string) ?? "",
    speaker: t.speaker as JournalTurnLine["speaker"],
    body: t.body as string,
    virtueTags: (t.virtue_tags as string[]) ?? [],
    charterRef: (t.charter_ref as string) ?? "",
    recordedByName: nameOf(names, t.recorded_by as string),
    recordedAt: t.recorded_at as string,
  }));
}

export async function loadCharter(): Promise<CharterDocLine[]> {
  const sb = await createServerSupabaseClient();
  const names = await profileNames(sb);
  const { data: docs } = await sb
    .from("meysingularity_charter_docs")
    .select("id, slug, title")
    .order("title");
  const { data: revs } = await sb
    .from("meysingularity_charter_revisions")
    .select("id, charter_id, version, title, body, change_note, authored_by, created_at")
    .order("version", { ascending: true });
  return (docs ?? []).map((d) => ({
    id: d.id as string,
    slug: d.slug as string,
    title: d.title as string,
    revisions: (revs ?? [])
      .filter((r) => r.charter_id === d.id)
      .map((r) => ({
        id: r.id as string,
        version: r.version as number,
        title: r.title as string,
        body: (r.body as string) ?? "",
        changeNote: (r.change_note as string) ?? "",
        authoredByName: nameOf(names, r.authored_by as string),
        createdAt: r.created_at as string,
      })),
  }));
}

export async function loadFindings(): Promise<FindingLine[]> {
  const sb = await createServerSupabaseClient();
  const names = await profileNames(sb);
  const { data } = await sb
    .from("meysingularity_findings")
    .select("id, title, summary, body, published, published_at, author_id, created_at")
    .order("created_at", { ascending: false });
  return (data ?? []).map((f) => ({
    id: f.id as string,
    title: f.title as string,
    summary: (f.summary as string) ?? "",
    body: (f.body as string) ?? "",
    published: f.published as boolean,
    publishedAt: (f.published_at as string | null) ?? null,
    authorName: nameOf(names, f.author_id as string),
    createdAt: f.created_at as string,
  }));
}

async function titleFor(
  sb: Sb,
  kind: LinkKind,
  id: string,
  caches: Map<LinkKind, Map<string, string>>,
): Promise<string> {
  let cache = caches.get(kind);
  if (!cache) {
    cache = new Map();
    caches.set(kind, cache);
  }
  const hit = cache.get(id);
  if (hit) return hit;
  const table: Record<LinkKind, string> = {
    experiment: "meysingularity_experiments",
    eval: "meysingularity_eval_sets",
    charter: "meysingularity_charter_revisions",
    journal: "meysingularity_journal_turns",
    finding: "meysingularity_findings",
  };
  const col: Record<LinkKind, string> = {
    experiment: "title",
    eval: "title",
    charter: "title",
    journal: "session_title",
    finding: "title",
  };
  const { data } = await sb.from(table[kind]).select(`id, ${col[kind]}`).eq("id", id).maybeSingle();
  const title = data ? String((data as unknown as Record<string, unknown>)[col[kind]] ?? id) : id;
  cache.set(id, title);
  return title;
}

export async function loadLinks(): Promise<ResearchLinkLine[]> {
  const sb = await createServerSupabaseClient();
  const names = await profileNames(sb);
  const { data } = await sb
    .from("meysingularity_research_links")
    .select("id, from_kind, from_id, to_kind, to_id, note, created_by, created_at")
    .order("created_at", { ascending: false });
  const caches = new Map<LinkKind, Map<string, string>>();
  const out: ResearchLinkLine[] = [];
  for (const l of data ?? []) {
    const fromKind = l.from_kind as LinkKind;
    const toKind = l.to_kind as LinkKind;
    out.push({
      id: l.id as string,
      fromKind,
      fromId: l.from_id as string,
      fromTitle: await titleFor(sb, fromKind, l.from_id as string, caches),
      toKind,
      toId: l.to_id as string,
      toTitle: await titleFor(sb, toKind, l.to_id as string, caches),
      note: (l.note as string) ?? "",
      createdByName: nameOf(names, l.created_by as string),
      createdAt: l.created_at as string,
    });
  }
  return out;
}

export async function loadSummary(): Promise<LabSummary> {
  const sb = await createServerSupabaseClient();
  const [experiments, runs, evalSets, scores, journal, charterCount, findings, sets] =
    await Promise.all([
      sb.from("meysingularity_experiments").select("id", { count: "exact", head: true }),
      sb.from("meysingularity_experiment_runs").select("id", { count: "exact", head: true }),
      sb.from("meysingularity_eval_sets").select("id", { count: "exact", head: true }),
      sb.from("meysingularity_eval_scores").select("id", { count: "exact", head: true }),
      sb.from("meysingularity_journal_turns").select("id", { count: "exact", head: true }),
      sb.from("meysingularity_charter_docs").select("id", { count: "exact", head: true }),
      sb.from("meysingularity_findings").select("id", { count: "exact", head: true }).eq("published", true),
      loadEvalSets(),
    ]);
  const charter = await loadCharter();
  const firstDoc = charter[0];
  const current = firstDoc ? currentVersion(firstDoc.revisions) : null;
  const latest = sets[0]?.trend ?? [];
  return {
    experiments: experiments.count ?? 0,
    runs: runs.count ?? 0,
    evalSets: evalSets.count ?? 0,
    scores: scores.count ?? 0,
    journalTurns: journal.count ?? 0,
    charterDocs: charterCount.count ?? 0,
    findingsPublished: findings.count ?? 0,
    latestTrend: latest,
    currentCharter: current ? { title: current.title, version: current.version } : null,
  };
}
