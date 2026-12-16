/**
 * Quest engine — pure evaluation of quest scripts against a state snapshot.
 * Zero imports beyond types + the parser, so the same code runs in Node
 * tests, the deployed MCP server, and any client mirror.
 *
 * Semantics are state-based, not event-stream-based: given the quests,
 * board rows, awards, and manifestations as they are RIGHT NOW, compute the
 * actions that converge them with what scripts demand. Offline writes that
 * arrive late are caught up by the next evaluation from state alone.
 */
import {
  parseQuestScript,
  type MeyQuestScriptCondition,
  type MeyQuestScriptParse,
} from "./quest-script.ts";

export interface MeyEngineQuestState {
  threshold?: number;
  closedThroughDay?: string;
  pendingThreshold?: number;
  pendingDay?: string;
}

export interface MeyEngineQuestPart {
  id: string;
  name: string;
  done: boolean;
  bonusMarks?: Array<{ element: string; points: number }>;
  manifestationId?: string | null;
}

export interface MeyEngineQuest {
  id: string;
  multi: boolean;
  status: string;
  done: boolean;
  primaryEye: string;
  bonusMarks?: Array<{ element: string; points: number }>;
  parts: MeyEngineQuestPart[];
  script?: string;
  scriptState?: MeyEngineQuestState;
}

export interface MeyEngineAward {
  id: string;
  questId: string;
  partId: string | null;
  day: string;
  points: number;
}

export interface MeyEngineBoardRow {
  element: string;
  day: string;
  status: string;
}

export interface MeyEngineManifestation {
  id: string;
  recipeId: string;
  status: string;
  rootCompleted: boolean;
}

export interface MeyEngineSnapshot {
  /** Today as a device-local day key (3am rule applied by the caller). */
  day: string;
  quests: MeyEngineQuest[];
  awards: MeyEngineAward[];
  board: MeyEngineBoardRow[];
  manifestations: MeyEngineManifestation[];
}

export type MeyEngineAction =
  | { kind: "complete-part"; questId: string; partId: string }
  | { kind: "uncomplete-part"; questId: string; partId: string }
  | { kind: "complete-quest"; questId: string }
  | { kind: "award"; questId: string; partId: null; day: string; awardId: string; points: number; mode: string }
  | { kind: "retract-award"; questId: string; awardId: string; day: string; mode: string }
  | { kind: "mark-eye"; questId: string; element: string; day: string }
  | { kind: "set-script-state"; questId: string; state: MeyEngineQuestState };

interface EvalContext {
  eventType: string;
  vars: Record<string, string>;
  manifestation?: MeyEngineManifestation;
}

// ---------------------------------------------------------------------------
// Day arithmetic — UTC on YYYY-MM-DD keys (string compare is chronological).
// ---------------------------------------------------------------------------

export function meyDayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function meyDayAfter(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Scores
// ---------------------------------------------------------------------------

function donesOn(board: MeyEngineBoardRow[], day: string): number {
  return board.filter((row) => row.day === day && row.status === "done").length;
}

/** All-in score for a day: board dones + every banked award that day. */
function fullScore(snapshot: MeyEngineSnapshot, day: string): number {
  const bonus = snapshot.awards
    .filter((award) => award.day === day)
    .reduce((sum, award) => sum + award.points, 0);
  return donesOn(snapshot.board, day) + bonus;
}

/** Raw score: excludes this quest's own script awards (the buff never feeds its own condition). */
function rawScore(snapshot: MeyEngineSnapshot, day: string, questId: string): number {
  const bonus = snapshot.awards
    .filter((award) => award.day === day && !(award.questId === questId && award.id.includes(":script:")))
    .reduce((sum, award) => sum + award.points, 0);
  return donesOn(snapshot.board, day) + bonus;
}

// ---------------------------------------------------------------------------
// Threshold roll — win ratchets up, fail/blank counts down by one.
// ---------------------------------------------------------------------------

function usesThreshold(parsed: MeyQuestScriptParse): boolean {
  for (const rule of parsed.rules) {
    if (rule.when && (rule.when.left === "threshold" || rule.when.right === "threshold")) return true;
    if (rule.when?.left === "score.margin") return true;
    for (const action of rule.actions) {
      if (action.name === "set-threshold") return true;
    }
  }
  return false;
}

function rollThreshold(
  snapshot: MeyEngineSnapshot,
  quest: MeyEngineQuest,
  state: MeyEngineQuestState,
): boolean {
  const today = snapshot.day;
  const yesterday = meyDayBefore(today);
  let changed = false;

  if (state.threshold == null || !state.closedThroughDay) {
    state.threshold = rawScore(snapshot, yesterday, quest.id);
    state.closedThroughDay = yesterday;
    changed = true;
    return changed;
  }

  let guard = 0;
  while (state.closedThroughDay < yesterday && guard < 3660) {
    guard += 1;
    const day = meyDayAfter(state.closedThroughDay);
    if (state.pendingDay === day && state.pendingThreshold != null) {
      state.threshold = state.pendingThreshold;
      delete state.pendingThreshold;
      delete state.pendingDay;
    } else {
      const raw = rawScore(snapshot, day, quest.id);
      state.threshold = raw > state.threshold ? raw : Math.max(0, state.threshold - 1);
    }
    state.closedThroughDay = day;
    changed = true;
  }
  return changed;
}

// ---------------------------------------------------------------------------
// Conditions
// ---------------------------------------------------------------------------

function resolveOperand(token: string, isVar: boolean, vars: Record<string, string>): string | number {
  if (!isVar) {
    const num = Number(token);
    return Number.isFinite(num) && token.trim() !== "" ? num : token;
  }
  const value = vars[token];
  if (value == null) return "";
  const num = Number(value);
  return Number.isFinite(num) && value.trim() !== "" ? num : value;
}

function evalCondition(
  condition: MeyQuestScriptCondition,
  vars: Record<string, string>,
): boolean {
  const left = resolveOperand(condition.left, true, vars);
  const right = resolveOperand(condition.right, condition.rightIsVar, vars);
  const ln = typeof left === "number" ? left : Number(left);
  const rn = typeof right === "number" ? right : Number(right);
  const numeric = Number.isFinite(ln) && Number.isFinite(rn) && String(left).trim() !== "" && String(right).trim() !== "";
  const a = numeric ? ln : String(left);
  const b = numeric ? rn : String(right);
  switch (condition.op) {
    case ">": return a > b;
    case ">=": return a >= b;
    case "<": return a < b;
    case "<=": return a <= b;
    case "=": return a === b;
    case "!=": return a !== b;
    default: return false;
  }
}

// ---------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------

/**
 * Evaluate every quest script against the snapshot. Returns the actions
 * that converge state with the scripts (deduplicated, order-stable).
 * Quests with unparseable scripts are skipped wholesale.
 */
export function evaluateQuestScripts(snapshot: MeyEngineSnapshot): MeyEngineAction[] {
  const actions: MeyEngineAction[] = [];
  const seen = new Set<string>();
  const emit = (action: MeyEngineAction) => {
    const key = JSON.stringify(action);
    if (seen.has(key)) return;
    seen.add(key);
    actions.push(action);
  };

  const today = snapshot.day;
  const yesterday = meyDayBefore(today);

  for (const quest of snapshot.quests) {
    const script = quest.script ?? "";
    if (script.trim() === "") continue;
    const parsed = parseQuestScript(script);
    if (!parsed.ok) continue;

    const state: MeyEngineQuestState = { ...(quest.scriptState ?? {}) };
    let stateChanged = false;
    if (usesThreshold(parsed)) {
      if (rollThreshold(snapshot, quest, state)) stateChanged = true;
    }

    const todayRaw = rawScore(snapshot, today, quest.id);
    const thresholdNow = state.threshold ?? rawScore(snapshot, yesterday, quest.id);
    const baseVars: Record<string, string> = {
      "score.today": String(fullScore(snapshot, today)),
      "score.todayRaw": String(todayRaw),
      "score.yesterday": String(fullScore(snapshot, yesterday)),
      "score.yesterdayRaw": String(rawScore(snapshot, yesterday, quest.id)),
      "score.margin": String(todayRaw - thresholdNow),
      threshold: String(thresholdNow),
      "quest.partsDone": String(quest.parts.filter((p) => p.done).length),
      "quest.partsTotal": String(quest.parts.length),
      "event.day": today,
    };

    const contexts: EvalContext[] = [
      { eventType: "transcend.changed", vars: { ...baseVars } },
      ...snapshot.manifestations.map((manifestation) => ({
        eventType: "manifestation.completed",
        vars: {
          ...baseVars,
          "event.recipeId": manifestation.recipeId,
          "event.manifestationId": manifestation.id,
        },
        manifestation,
      })),
    ];

    for (const rule of parsed.rules) {
      for (const ctx of contexts) {
        if (ctx.eventType !== rule.event) continue;
        const holds = !rule.when || evalCondition(rule.when, ctx.vars);

        for (const action of rule.actions) {
          if (action.name === "complete-part") {
            const arg = action.args[0];
            let part: MeyEngineQuestPart | undefined;
            if (arg == null || arg === "event.manifestationId") {
              const manifestationId = ctx.vars["event.manifestationId"];
              part = quest.parts.find((p) => p.manifestationId === manifestationId);
              if (part && ctx.manifestation) {
                // Bound part: converge with the manifestation's root state.
                const desired = holds && ctx.manifestation.rootCompleted;
                if (desired && !part.done) emit({ kind: "complete-part", questId: quest.id, partId: part.id });
                if (!desired && part.done) emit({ kind: "uncomplete-part", questId: quest.id, partId: part.id });
                continue;
              }
            } else {
              part =
                quest.parts.find((p) => p.id === arg) ??
                quest.parts.find((p) => p.manifestationId === arg);
            }
            if (part && holds && !part.done) {
              emit({ kind: "complete-part", questId: quest.id, partId: part.id });
            }
          } else if (action.name === "complete-quest") {
            if (holds && !quest.done) emit({ kind: "complete-quest", questId: quest.id });
          } else if (action.name === "award") {
            const points = Math.max(0, Math.floor(Number(action.args[0]) || 0));
            const mode = action.args[1] ?? "once";
            const awardId = mode === "once" ? `${quest.id}:script:once` : `${quest.id}:script:${today}`;
            const existing = snapshot.awards.find((a) => a.id === awardId);
            if (holds) {
              if (!existing) {
                emit({ kind: "award", questId: quest.id, partId: null, day: today, awardId, points, mode });
              }
            } else if (mode === "while-holds" && existing) {
              emit({ kind: "retract-award", questId: quest.id, awardId, day: today, mode });
            }
          } else if (action.name === "mark-eye") {
            const element = action.args[0];
            if (holds && element) emit({ kind: "mark-eye", questId: quest.id, element, day: today });
          } else if (action.name === "set-threshold") {
            if (!holds) continue;
            const expr = action.args[0] ?? "";
            const isVar = (Object.keys(ctx.vars) as string[]).includes(expr);
            const value = resolveOperand(expr, isVar, ctx.vars);
            const num = typeof value === "number" ? value : Number(value);
            if (Number.isFinite(num)) {
              state.pendingThreshold = Math.floor(num);
              state.pendingDay = today;
              stateChanged = true;
            }
          }
        }
      }
    }

    if (stateChanged) {
      emit({ kind: "set-script-state", questId: quest.id, state });
    }
  }

  return actions;
}
