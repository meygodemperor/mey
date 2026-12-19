/**
 * MeyMatrix derived logic — pure functions over the trainee's own
 * rows. No server imports, no I/O: the same derivations run in
 * Server Components, API routes and the browser assistant seat.
 *
 * Honesty rules baked in here:
 * - Skill levels are DERIVED: a session-evidence level computed by
 *   the formula below, combined with the latest manual assessment
 *   by taking the higher of the two. Both numbers are shown.
 * - The export parser reports exactly what it recognised, what it
 *   ignored and why rows were skipped. Nothing is guessed silently.
 * - Assistant answers are rule-based summaries computed from rows.
 *   They are labelled as such everywhere they render.
 */
import type {
  AssessmentRow,
  Catalogue,
  Programme,
  SessionRow,
  Skill,
  Stage,
} from "./board-types";

/* ------------------------------------------------------------------ */
/* Skill progression                                                   */
/* ------------------------------------------------------------------ */

export interface SkillDerivation {
  skill: Skill;
  /** Sessions that count as evidence for this skill. */
  sessionCount: number;
  scoredCount: number;
  avgScore: number | null;
  bestScore: number | null;
  /** Level from session evidence alone (0 = unrated, else 1-6). */
  derivedLevel: number;
  /** Latest manual assessment level, or null. */
  manualLevel: number | null;
  manualNote: string | null;
  manualAt: string | null;
  /** Shown level: max(derived, manual). */
  level: number;
}

/**
 * Session evidence for a skill: rows tagged with the skill directly,
 * plus rows in scenarios linked to the skill.
 */
export function sessionsForSkill(
  skill: Skill,
  sessions: SessionRow[],
  catalogue: Catalogue,
): SessionRow[] {
  const scenarioSlugs = new Set(
    catalogue.scenarios
      .filter((sc) =>
        catalogue.scenarioSkills.some(
          (l) => l.scenario_id === sc.id && l.skill_id === skill.id,
        ),
      )
      .map((sc) => sc.slug),
  );
  return sessions.filter(
    (s) => s.skill_id === skill.id || scenarioSlugs.has(s.scenario_slug),
  );
}

/**
 * The derivation formula, stated plainly so a trainee can check it:
 *   derived = round(1 + (avgScore/100)*3.5 + (min(sessions,8)/8)*1.5)
 * clamped to 1..6. Score carries the level; repetitions prove it
 * was not luck. Unscored sessions count as repetitions only through
 * scoredCount — a run with no score cannot invent a level.
 */
export function deriveSkillLevel(
  skill: Skill,
  sessions: SessionRow[],
  assessments: AssessmentRow[],
  catalogue: Catalogue,
): SkillDerivation {
  const evidence = sessionsForSkill(skill, sessions, catalogue);
  const scored = evidence.filter((s) => s.score !== null);
  const avgScore = scored.length
    ? scored.reduce((a, s) => a + (s.score ?? 0), 0) / scored.length
    : null;
  const bestScore = scored.length
    ? Math.max(...scored.map((s) => s.score ?? 0))
    : null;
  let derivedLevel = 0;
  if (avgScore !== null && scored.length > 0) {
    const raw =
      1 + (avgScore / 100) * 3.5 + (Math.min(scored.length, 8) / 8) * 1.5;
    derivedLevel = Math.min(6, Math.max(1, Math.round(raw)));
  }
  const mine = assessments
    .filter((a) => a.skill_id === skill.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const manual = mine[0] ?? null;
  return {
    skill,
    sessionCount: evidence.length,
    scoredCount: scored.length,
    avgScore,
    bestScore,
    derivedLevel,
    manualLevel: manual?.level ?? null,
    manualNote: manual?.note || null,
    manualAt: manual?.created_at ?? null,
    level: Math.max(derivedLevel, manual?.level ?? 0),
  };
}

export function deriveAllSkills(
  catalogue: Catalogue,
  sessions: SessionRow[],
  assessments: AssessmentRow[],
): SkillDerivation[] {
  return catalogue.skills.map((sk) =>
    deriveSkillLevel(sk, sessions, assessments, catalogue),
  );
}

/* ------------------------------------------------------------------ */
/* Scenario scores — best, latest, trend (failure costs nothing)       */
/* ------------------------------------------------------------------ */

export interface ScenarioStats {
  scenarioSlug: string;
  sessions: number;
  attemptsTotal: number;
  best: number | null;
  latest: number | null;
  avg: number | null;
  /** Second-half average minus first-half average (points), or null. */
  trend: number | null;
  /** Chronological scored runs, for the sparkline. */
  scores: number[];
  heartRates: number[];
  lastPlayedAt: string | null;
}

export function scenarioStats(sessions: SessionRow[]): ScenarioStats[] {
  const bySlug = new Map<string, SessionRow[]>();
  for (const s of sessions) {
    const list = bySlug.get(s.scenario_slug) ?? [];
    list.push(s);
    bySlug.set(s.scenario_slug, list);
  }
  const out: ScenarioStats[] = [];
  for (const [scenarioSlug, rows] of bySlug) {
    const sorted = [...rows].sort((a, b) => a.played_at.localeCompare(b.played_at));
    const scored = sorted.filter((s) => s.score !== null);
    const scores = scored.map((s) => s.score ?? 0);
    let trend: number | null = null;
    if (scores.length >= 2) {
      const half = Math.floor(scores.length / 2);
      const first = scores.slice(0, half);
      const second = scores.slice(half);
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      trend = Math.round((mean(second) - mean(first)) * 10) / 10;
    }
    out.push({
      scenarioSlug,
      sessions: sorted.length,
      attemptsTotal: sorted.reduce((a, s) => a + s.attempts, 0),
      best: scores.length ? Math.max(...scores) : null,
      latest: scores.length ? scores[scores.length - 1] : null,
      avg: scores.length
        ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
        : null,
      trend,
      scores,
      heartRates: sorted
        .map((s) => s.heart_rate_avg)
        .filter((hr): hr is number => hr !== null),
      lastPlayedAt: sorted[sorted.length - 1]?.played_at ?? null,
    });
  }
  return out.sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""));
}

export function scenarioTitle(catalogue: Catalogue, slug: string): string {
  return catalogue.scenarios.find((s) => s.slug === slug)?.title ?? slug;
}

/* ------------------------------------------------------------------ */
/* Programme stage progress                                            */
/* ------------------------------------------------------------------ */

export interface StageProgress extends Stage {
  best: number | null;
  cleared: boolean;
}

export function stageProgress(
  stage: Stage,
  stats: ScenarioStats[],
): StageProgress {
  const best = stats.find((s) => s.scenarioSlug === stage.scenario_slug)?.best ?? null;
  return { ...stage, best, cleared: best !== null && best >= stage.target_score };
}

export function programmeProgress(
  programme: Programme,
  stages: Stage[],
  stats: ScenarioStats[],
): { programme: Programme; stages: StageProgress[]; clearedCount: number; current: StageProgress | null } {
  const own = stages
    .filter((s) => s.programme_id === programme.id)
    .sort((a, b) => a.sort - b.sort)
    .map((s) => stageProgress(s, stats));
  return {
    programme,
    stages: own,
    clearedCount: own.filter((s) => s.cleared).length,
    current: own.find((s) => !s.cleared) ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Export parser — CSV / JSON from headset & simulator exports        */
/* ------------------------------------------------------------------ */

export interface ParsedSessionRow {
  scenarioSlug: string;
  skillSlug: string | null;
  durationSec: number | null;
  score: number | null;
  heartRateAvg: number | null;
  heartRateMax: number | null;
  attempts: number;
  playedAt: string | null;
  clientSessionId: string;
  raw: Record<string, string>;
}

export interface ParseResult {
  format: "csv" | "json";
  rows: ParsedSessionRow[];
  rowsTotal: number;
  skipped: { row: number; reason: string }[];
  /** Columns the parser recognised, by canonical name. */
  columnsUsed: string[];
  /** Columns present but not recognised (reported, never guessed). */
  columnsIgnored: string[];
}

const ALIASES: Record<string, string[]> = {
  scenario: ["scenario", "scenarioname", "scenariotitle", "level", "map", "stage", "mission"],
  score: ["score", "points", "percent", "percentage", "accuracy", "result", "value"],
  duration: ["duration", "durationsec", "durationseconds", "durationsecs", "time", "timesec", "playtime", "playedsec", "lengthsec"],
  heartRateAvg: ["heartrate", "heartrateavg", "heartavg", "avghr", "avgheartrate", "bpm", "hr", "heartratebpm"],
  heartRateMax: ["heartratemax", "maxhr", "maxheartrate", "hrmax"],
  playedAt: ["playedat", "date", "timestamp", "endedat", "completedat", "datetime", "played", "starttime", "endtime"],
  attempts: ["attempts", "runs", "tries", "attemptcount"],
  skill: ["skill", "skillslug"],
};

function normHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function headerMap(headers: string[]): { map: Map<string, string>; ignored: string[] } {
  const map = new Map<string, string>();
  const ignored: string[] = [];
  for (const h of headers) {
    const n = normHeader(h);
    const canonical = Object.entries(ALIASES).find(([, list]) => list.includes(n))?.[0];
    if (canonical && !map.has(canonical)) map.set(canonical, h);
    else ignored.push(h);
  }
  return { map, ignored };
}

export function slugifyScenario(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseDuration(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(t)) {
    const parts = t.split(":").map(Number);
    return parts.length === 3
      ? parts[0] * 3600 + parts[1] * 60 + parts[2]
      : parts[0] * 60 + parts[1];
  }
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function parseNumber(raw: string): number | null {
  const t = raw.trim().replace(/%$/, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function fnvHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function rowToParsed(
  rec: Record<string, string>,
  map: Map<string, string>,
  index: number,
  fileName: string,
): { row?: ParsedSessionRow; reason?: string } {
  const get = (canonical: string) => {
    const key = map.get(canonical);
    return key ? (rec[key] ?? "") : "";
  };
  const scenarioRaw = get("scenario").trim();
  if (!scenarioRaw) return { reason: "no scenario column value" };
  const scenarioSlug = slugifyScenario(scenarioRaw);
  if (!scenarioSlug) return { reason: "scenario name slugifies to empty" };

  const scoreRaw = get("score");
  const score = scoreRaw.trim() ? parseNumber(scoreRaw) : null;
  if (scoreRaw.trim() && score === null) return { reason: `score "${scoreRaw}" is not a number` };
  if (score !== null && (score < 0 || score > 100)) {
    return { reason: `score ${score} outside 0–100 (this parser expects a percentage)` };
  }

  const hrAvg = parseNumber(get("heartRateAvg"));
  const hrMax = parseNumber(get("heartRateMax"));
  const durationSec = get("duration") ? parseDuration(get("duration")) : null;
  const attemptsRaw = parseNumber(get("attempts"));
  const attempts =
    attemptsRaw !== null && attemptsRaw >= 1 ? Math.floor(attemptsRaw) : 1;
  const playedRaw = get("playedAt").trim();
  let playedAt: string | null = null;
  if (playedRaw) {
    const d = new Date(playedRaw);
    playedAt = Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const skillRaw = get("skill").trim();
  const clientSessionId = `imp-${fnvHex(
    `${fileName}|${index}|${scenarioSlug}|${playedAt ?? playedRaw}|${score ?? ""}`,
  )}-${index}`;

  return {
    row: {
      scenarioSlug,
      skillSlug: skillRaw ? slugifyScenario(skillRaw) : null,
      durationSec,
      score,
      heartRateAvg: hrAvg !== null && hrAvg >= 30 && hrAvg <= 220 ? Math.round(hrAvg) : null,
      heartRateMax: hrMax !== null && hrMax >= 30 && hrMax <= 240 ? Math.round(hrMax) : null,
      attempts,
      playedAt,
      clientSessionId,
      raw: rec,
    },
  };
}

/** Minimal quoted-CSV reader (commas, double-quoted fields, CRLF). */
function parseCsv(text: string): { headers: string[]; records: Record<string, string>[] } {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((h) => h.trim());
  const records = rows.slice(1).map((cells) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => { rec[h] = cells[i] ?? ""; });
    return rec;
  });
  return { headers, records };
}

export class ParseError extends Error {}

/**
 * Parse a headset/simulator export. Format is sniffed from content
 * (leading `[`/`{` → JSON, including NDJSON lines), never trusted
 * from the file name alone; the detected format is reported back.
 */
export function parseExport(text: string, fileName: string): ParseResult {
  const trimmed = text.trim();
  if (!trimmed) throw new ParseError("The file is empty — nothing to parse.");

  let records: Record<string, string>[] = [];
  let headers: string[] = [];
  let format: "csv" | "json" = "csv";

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    format = "json";
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      // NDJSON: one JSON object per line.
      const lines = trimmed.split(/\r?\n/).filter((l) => l.trim() !== "");
      try {
        parsed = lines.map((l) => JSON.parse(l) as unknown);
      } catch {
        throw new ParseError(
          "Starts like JSON but does not parse as JSON or NDJSON. Export again, or save the file as CSV.",
        );
      }
    }
    let list: unknown[] = [];
    if (Array.isArray(parsed)) list = parsed;
    else if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const nested = [obj.sessions, obj.rows, obj.exports, obj.data].find(Array.isArray);
      list = nested ? (nested as unknown[]) : [parsed];
    }
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const rec: Record<string, string> = {};
      for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
        rec[k] = v === null || v === undefined ? "" : String(v);
        if (!headers.includes(k)) headers.push(k);
      }
      records.push(rec);
    }
    if (!records.length) {
      throw new ParseError("JSON held no session objects the parser could read.");
    }
  } else {
    const csv = parseCsv(trimmed);
    headers = csv.headers;
    records = csv.records;
    if (!headers.length) {
      throw new ParseError(
        "No header row found. This parser expects a CSV with headers (scenario, score, …) or a JSON array of session objects.",
      );
    }
  }

  const { map, ignored } = headerMap(headers);
  if (!map.has("scenario")) {
    throw new ParseError(
      `No recognised scenario column. Headers seen: ${headers.join(", ") || "(none)"}. ` +
        `Rename one to scenario / level / map to import. Recognised: ${Object.values(ALIASES).flat().join(", ")}.`,
    );
  }

  const rows: ParsedSessionRow[] = [];
  const skipped: ParseResult["skipped"] = [];
  records.forEach((rec, i) => {
    const r = rowToParsed(rec, map, i + 1, fileName);
    if (r.row) rows.push(r.row);
    else skipped.push({ row: i + 1, reason: r.reason ?? "unreadable row" });
  });

  return {
    format,
    rows,
    rowsTotal: records.length,
    skipped,
    columnsUsed: [...map.keys()],
    columnsIgnored: ignored,
  };
}

/* ------------------------------------------------------------------ */
/* Assistant — rule-based derived summaries (labelled as such)         */
/* ------------------------------------------------------------------ */

export interface AssistantContext {
  displayName: string;
  catalogue: Catalogue;
  sessions: SessionRow[];
  skills: SkillDerivation[];
  stats: ScenarioStats[];
  importsCount: number;
}

function fmtScore(n: number | null): string {
  return n === null ? "no scored run yet" : `${Math.round(n)}`;
}

/** The standing derived summary, generated from the trainee's rows. */
export function derivedSummary(ctx: AssistantContext): string[] {
  const lines: string[] = [];
  const scored = ctx.sessions.filter((s) => s.score !== null);
  lines.push(
    `You have ${ctx.sessions.length} session row${ctx.sessions.length === 1 ? "" : "s"} on record ` +
      `(${scored.length} scored, ${ctx.importsCount} import${ctx.importsCount === 1 ? "" : "s"} parsed).`,
  );
  if (ctx.stats.length) {
    const best = [...ctx.stats].sort((a, b) => (b.best ?? -1) - (a.best ?? -1))[0];
    lines.push(
      `Best scenario so far: ${scenarioTitle(ctx.catalogue, best.scenarioSlug)} at ${fmtScore(best.best)} ` +
        `across ${best.attemptsTotal} attempt${best.attemptsTotal === 1 ? "" : "s"}.`,
    );
  }
  const rated = ctx.skills.filter((s) => s.level > 0);
  if (rated.length) {
    const weakest = [...rated].sort((a, b) => a.level - b.level || (a.avgScore ?? 99) - (b.avgScore ?? 99))[0];
    lines.push(
      `Weakest rated skill: ${weakest.skill.title} at level ${weakest.level}/6 ` +
        `(derived ${weakest.derivedLevel}${weakest.manualLevel ? `, assessed ${weakest.manualLevel}` : ""}).`,
    );
  }
  const withHr = ctx.stats.flatMap((s) => s.heartRates);
  if (withHr.length >= 3) {
    const first = withHr.slice(0, Math.floor(withHr.length / 2));
    const second = withHr.slice(Math.floor(withHr.length / 2));
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const delta = Math.round(mean(second) - mean(first));
    lines.push(
      delta !== 0
        ? `Heart rate across scored runs with bpm: average moved ${delta > 0 ? "+" : ""}${delta} bpm from the earlier half of your runs to the later half.`
        : `Heart rate is holding steady across the runs that recorded bpm.`,
    );
  }
  return lines;
}

/** Rule-based answers to keyword questions over the trainee's rows. */
export function assistantAnswer(ctx: AssistantContext, question: string): string {
  const q = question.toLowerCase();
  const scored = ctx.sessions.filter((s) => s.score !== null);

  if (/(best|highest|top)/.test(q) && ctx.stats.length) {
    const best = [...ctx.stats].sort((a, b) => (b.best ?? -1) - (a.best ?? -1))[0];
    return (
      `Your best scored run is ${scenarioTitle(ctx.catalogue, best.scenarioSlug)} ` +
      `at ${fmtScore(best.best)} (latest ${fmtScore(best.latest)}, average ${best.avg ?? "—"}). ` +
      `That scenario has ${best.sessions} session row${best.sessions === 1 ? "" : "s"} and ${best.attemptsTotal} attempts on record.`
    );
  }
  if (/(weak|worst|lowest|improve|next)/.test(q)) {
    const rated = ctx.skills.filter((s) => s.level > 0);
    const unrated = ctx.skills.filter((s) => s.level === 0);
    const weakest = rated.length
      ? [...rated].sort((a, b) => a.level - b.level || (a.avgScore ?? 99) - (b.avgScore ?? 99))[0]
      : null;
    const parts: string[] = [];
    if (weakest) {
      parts.push(
        `Weakest rated skill: ${weakest.skill.title} (level ${weakest.level}/6 from ${weakest.scoredCount} scored session${weakest.scoredCount === 1 ? "" : "s"}).`,
      );
    }
    if (unrated.length) {
      parts.push(
        `Still unrated: ${unrated.map((s) => s.skill.title).join(", ")}. One scored run in a linked scenario rates them.`,
      );
    }
    return parts.length ? parts.join(" ") : "No rated skills yet — import or log one scored session and the board will have something to say.";
  }
  if (/(heart|bpm|pulse|calm|composure)/.test(q)) {
    const withHr = ctx.sessions.filter((s) => s.heart_rate_avg !== null);
    if (!withHr.length) {
      return "No heart-rate data in your rows yet. Wear the strap (or include bpm columns in an export) and composure answers will have numbers behind them.";
    }
    const avgs = withHr.map((s) => s.heart_rate_avg ?? 0);
    const lo = Math.min(...avgs);
    const hi = Math.max(...avgs);
    return `Heart rate appears in ${withHr.length} of your ${ctx.sessions.length} rows: lowest average ${lo} bpm, highest ${hi} bpm. Your calmest recorded run was ${scenarioTitle(ctx.catalogue, withHr.reduce((a, b) => ((a.heart_rate_avg ?? 999) <= (b.heart_rate_avg ?? 999) ? a : b)).scenario_slug)}.`;
  }
  if (/(how many|count|sessions|runs|attempts)/.test(q)) {
    const attempts = ctx.sessions.reduce((a, s) => a + s.attempts, 0);
    return `${ctx.sessions.length} session rows (${scored.length} scored), ${attempts} total attempts across ${new Set(ctx.sessions.map((s) => s.scenario_slug)).size} scenarios, from ${ctx.importsCount} parsed import${ctx.importsCount === 1 ? "" : "s"}.`;
  }
  if (/(skill|level|progress|targeting|composure|locomotion|awareness|threat|gear)/.test(q)) {
    const lines = ctx.skills.map(
      (s) =>
        `${s.skill.title}: level ${s.level}/6 (derived ${s.derivedLevel}${s.manualLevel ? `, assessed ${s.manualLevel}` : ""}, ${s.scoredCount} scored)`,
    );
    return `Skill levels derived from your rows:\n${lines.join("\n")}`;
  }
  if (/(import|upload|parse|csv|json|file)/.test(q)) {
    return "Imports live on the Import seat: upload a headset or simulator CSV/JSON export, and the parse job reads scenario, score, duration, heart rate and attempt counts. Columns it recognises are listed on that page; anything else is reported as ignored, never silently swallowed.";
  }
  if (scored.length === 0) {
    return "No scored sessions yet, so there is nothing to derive from. Import an export or log a scored practice run, then ask again — I answer only from your rows.";
  }
  return derivedSummary(ctx).join("\n");
}

export const ASSISTANT_QUESTIONS = [
  "Summarise my training",
  "What is my best scenario?",
  "What should I work on next?",
  "How is my heart rate trending?",
  "How many sessions and attempts do I have?",
  "Show my skill levels",
] as const;
