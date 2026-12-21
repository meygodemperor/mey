/**
 * Server quest evaluation — the cloud half of the quest engine. Reads the
 * quest/board/award/manifestation tables, runs the pure evaluator
 * (`quest-engine.ts`), and applies the converging actions as service-role
 * writes. Called inline after quest-relevant MCP writes and from
 * `POST /api/quests/evaluate` after client writes. Idempotent by
 * construction: deterministic award ids + done-guards make re-runs no-ops,
 * and offline-queued rows are caught up from state on the next run.
 */
import { meyMcpService } from "./service";
import {
  evaluateQuestScripts,
  type MeyEngineAction,
  type MeyEngineQuestPart,
} from "../quest-engine";

const nowIso = (): string => new Date().toISOString();

/** Overcome Lust quest id — canonical seed in lib/quests.ts, client mirror
 * in lib/transcend.ts. Kept local here (like the abyss mirror in data.ts)
 * so the evaluator route never pulls the client store module. */
const MEY_OVERCOME_LUST_QUEST_ID = "seed-overcome-lust";

interface ServerQuestRow {
  id: string;
  name: string;
  description: string;
  multi: boolean;
  status: string;
  primary_eye: string;
  done: boolean;
  bonus_marks: Array<{ element: string; points: number }>;
  parts: MeyEngineQuestPart[];
  script: string;
  script_state: { threshold?: number; closedThroughDay?: string; pendingThreshold?: number; pendingDay?: string };
  updated_at: string;
}

interface ServerAwardRow {
  id: string;
  quest_id: string;
  part_id: string | null;
  day: string;
  points: number;
}

interface ServerManifestationRow {
  id: string;
  recipe_id: string;
  nodes: Array<{ id: string; completed?: boolean }>;
  root_id: string;
}

function bonusPoints(marks: Array<{ points: number }> | undefined): number {
  return (marks ?? []).reduce((sum, mark) => sum + Math.max(0, Math.floor(mark.points)), 0);
}

/** Derive multi-quest status after parts move. */
function finalizeStatus(quest: ServerQuestRow): void {
  if (quest.multi) {
    quest.status =
      quest.parts.length > 0 && quest.parts.every((p) => p.done) ? "completed" : quest.status === "completed" ? "active" : quest.status;
  } else {
    quest.status = quest.done ? "completed" : quest.status === "completed" ? "active" : quest.status;
  }
}

export interface MeyQuestEvalSummary {
  day: string;
  actions: number;
  applied: number;
  questsTouched: string[];
}

/** Evaluate all quest scripts for one user as of `day`, applying convergences. */
export async function evaluateMeyQuestsForUser(userId: string, day: string): Promise<MeyQuestEvalSummary> {
  const client = meyMcpService();

  const [questRows, awardRows, manifestationRows, boardRows] = await Promise.all([
    client.from("meyavatar_quests")
      .select("id,name,description,multi,status,primary_eye,done,bonus_marks,parts,script,script_state,updated_at")
      .eq("user_id", userId),
    client.from("meyavatar_quest_awards")
      .select("id,quest_id,part_id,day,points")
      .eq("user_id", userId),
    client.from("meyavatar_manifestations")
      .select("id,recipe_id,nodes,root_id,status")
      .eq("user_id", userId),
    client.from("meyavatar_transcend")
      .select("element,day,status,note,auto")
      .eq("user_id", userId),
  ]);
  for (const result of [questRows, awardRows, manifestationRows, boardRows]) {
    if (result.error) throw result.error;
  }

  const quests = new Map<string, ServerQuestRow>();
  for (const row of (questRows.data ?? []) as ServerQuestRow[]) {
    quests.set(row.id, {
      ...row,
      bonus_marks: row.bonus_marks ?? [],
      parts: (row.parts ?? []).map((p) => ({ ...p, bonusMarks: p.bonusMarks ?? [], manifestationId: p.manifestationId ?? null })),
      script_state: row.script_state ?? {},
    });
  }
  const board = (boardRows.data ?? []) as Array<{ element: string; day: string; status: string; note: string; auto?: boolean }>;
  const noteByKey = new Map(board.map((row) => [`${row.element}:${row.day}`, row.note] as const));

  const actions: MeyEngineAction[] = evaluateQuestScripts({
    day,
    quests: [...quests.values()].map((q) => ({
      id: q.id,
      multi: q.multi,
      status: q.status,
      done: q.done,
      primaryEye: q.primary_eye,
      bonusMarks: q.bonus_marks,
      parts: q.parts,
      script: q.script,
      scriptState: q.script_state,
    })),
    awards: ((awardRows.data ?? []) as ServerAwardRow[]).map((a) => ({
      id: a.id, questId: a.quest_id, partId: a.part_id, day: a.day, points: a.points,
    })),
    board: board.map((row) => ({ element: row.element, day: row.day, status: row.status })),
    manifestations: ((manifestationRows.data ?? []) as ServerManifestationRow[]).map((m) => ({
      id: m.id,
      recipeId: m.recipe_id,
      status: "",
      rootCompleted: !!m.nodes?.find((n) => n.id === m.root_id)?.completed,
    })),
  });

  const touched = new Set<string>();
  let applied = 0;

  async function markEye(element: string, eyeDay: string): Promise<void> {
    const { error } = await client.from("meyavatar_transcend").upsert(
      {
        user_id: userId,
        element,
        day: eyeDay,
        status: "done",
        note: noteByKey.get(`${element}:${eyeDay}`) ?? "",
        // Quest-driven marks are manual-grade: they clear any auto flag so
        // the mark persists against the abyss auto derivation.
        auto: false,
        updated_at: nowIso(),
      },
      { onConflict: "user_id,element,day" },
    );
    if (error) throw error;
  }

  // Awards are one-shot per id: the first bank fixes the day forever.
  // Re-upserting on a later evaluation would re-stamp `day` to the
  // evaluation day and resurrect yesterday's bonus on today's card.
  const existingAwardIds = new Set(((awardRows.data ?? []) as ServerAwardRow[]).map((a) => a.id));

  async function bankAward(id: string, questId: string, partId: string | null, points: number): Promise<void> {
    if (points <= 0 || existingAwardIds.has(id)) return;
    const { error } = await client.from("meyavatar_quest_awards").upsert(
      { user_id: userId, id, quest_id: questId, part_id: partId, day, points, updated_at: nowIso() },
      { onConflict: "user_id,id" },
    );
    if (error) throw error;
    existingAwardIds.add(id);
  }

  async function retractAward(id: string): Promise<void> {
    const { error } = await client.from("meyavatar_quest_awards")
      .delete()
      .eq("user_id", userId)
      .eq("id", id);
    if (error) throw error;
  }

  for (const action of actions) {
    const quest = quests.get(action.questId);
    if (!quest) continue;
    touched.add(quest.id);

    if (action.kind === "complete-part") {
      const part = quest.parts.find((p) => p.id === action.partId);
      if (!part || part.done) continue;
      await markEye(quest.primary_eye, day);
      await bankAward(`${quest.id}:${part.id}`, quest.id, part.id, bonusPoints(part.bonusMarks));
      part.done = true;
      finalizeStatus(quest);
      applied += 1;
    } else if (action.kind === "uncomplete-part") {
      const part = quest.parts.find((p) => p.id === action.partId);
      if (!part || !part.done) continue;
      await retractAward(`${quest.id}:${part.id}`);
      part.done = false;
      finalizeStatus(quest);
      applied += 1;
    } else if (action.kind === "complete-quest") {
      // Multi quests never flip `done`, so the engine re-emits
      // complete-quest on every pass — skip once completed, or the
      // primary eye gets re-marked done every new day.
      const alreadyCompleted = quest.multi
        ? quest.status === "completed" && quest.parts.every((p) => p.done)
        : quest.done && quest.status === "completed";
      if (alreadyCompleted) continue;
      await markEye(quest.primary_eye, day);
      if (!quest.multi) {
        await bankAward(`${quest.id}:quest`, quest.id, null, bonusPoints(quest.bonus_marks));
        quest.done = true;
      }
      quest.status = "completed";
      applied += 1;
    } else if (action.kind === "award") {
      await bankAward(action.awardId, quest.id, null, action.points);
      applied += 1;
    } else if (action.kind === "retract-award") {
      await retractAward(action.awardId);
      applied += 1;
    } else if (action.kind === "mark-eye") {
      await markEye(action.element, action.day);
      applied += 1;
    } else if (action.kind === "set-script-state") {
      quest.script_state = { ...action.state };
      applied += 1;
    }
  }

  // Overcome Lust (permanent, script-inert): while its quest is active,
  // sacrifice (cross) auto-completes for `day` — the server mirror of
  // recomputeMeySacrificeAuto in lib/transcend.ts. A manual cross row
  // (auto falsy, including a manual off today) always persists for the
  // day; only auto/missing rows follow the quest's active state. Runs
  // after script actions and never marks the quest touched (its row is
  // not rewritten by evaluation). Idempotent like every action above.
  const lustQuest = quests.get(MEY_OVERCOME_LUST_QUEST_ID);
  if (lustQuest) {
    const cross = board.find((row) => row.element === "cross" && row.day === day);
    if (!cross || cross.auto) {
      const desired = lustQuest.status === "active" ? "done" : "off";
      if (cross?.status !== desired && (cross || desired === "done")) {
        const { error } = await client.from("meyavatar_transcend").upsert(
          {
            user_id: userId,
            element: "cross",
            day,
            status: desired,
            note: noteByKey.get(`cross:${day}`) ?? "",
            auto: true,
            updated_at: nowIso(),
          },
          { onConflict: "user_id,element,day" },
        );
        if (error) throw error;
        applied += 1;
      }
    }
  }

  for (const questId of touched) {
    const quest = quests.get(questId);
    if (!quest) continue;
    const { error } = await client.from("meyavatar_quests").upsert(
      {
        user_id: userId,
        id: quest.id,
        name: quest.name,
        description: quest.description,
        multi: quest.multi,
        status: quest.status,
        primary_eye: quest.primary_eye,
        done: quest.done,
        bonus_marks: quest.bonus_marks,
        parts: quest.parts,
        script: quest.script,
        script_state: quest.script_state,
        updated_at: nowIso(),
      },
      { onConflict: "user_id,id" },
    );
    if (error) throw error;
  }

  return { day, actions: actions.length, applied, questsTouched: [...touched] };
}
