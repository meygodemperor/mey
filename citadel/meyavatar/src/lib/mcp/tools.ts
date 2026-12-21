/**
 * MeyAvatar MCP tools — the account, addressable by any agent. Every tool
 * reads the verified session from the request store (`ctx.ts`) that the
 * route's auth gate filled; elements validate against the kit's gateway
 * list, so the board's vocabulary is never duplicated here. Every tool
 * carries an input schema — even empty ones — so the executor's calling
 * convention is uniform.
 */
import { z } from "zod";
import { GATEWAY_ELEMENTS, type MeyGatewayElement } from "@meymatrix/ui";
import { meyMcpRequestStore } from "./ctx";
import * as data from "./data";
import * as questData from "./data-quests";
import { QUEST_SCRIPT_GRAMMAR, QUEST_SCRIPT_VERSION, parseQuestScript } from "../quest-script";
import { MEY_MCP_DAY_PATTERN, meyMcpDaysBefore, meyMcpToday } from "./day";

export interface MeyMcpCtx {
  userId: string;
  timezone: string | null;
}

type MeyMcpToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

type MeyMcpRegisterTool = (
  name: string,
  spec: { title?: string; description: string; inputSchema?: unknown },
  handler: (args: unknown) => Promise<MeyMcpToolResult>,
) => unknown;

const elementSchema = z.enum(
  [...GATEWAY_ELEMENTS] as unknown as [MeyGatewayElement, ...MeyGatewayElement[]],
);
const daySchema = z.string().regex(MEY_MCP_DAY_PATTERN);
const amountSchema = z.union([z.string(), z.number()]).nullable().optional();
const verdictSchema = z.enum(["yes", "no"]).nullable().optional();

/** The verified session from the auth gate — user id and consent timezone. */
function meyMcpCtx(): MeyMcpCtx {
  const store = meyMcpRequestStore.getStore();
  const userId = store?.session.userId ?? "";
  if (!userId || !store) throw new Error("[meyavatar/mcp] unauthenticated tool context");
  return { userId, timezone: store.session.timezone };
}

function meyMcpText(value: unknown): MeyMcpToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

// ---------------------------------------------------------------------------
// Tool handlers — parse, resolve the user, act, answer with JSON text.
// ---------------------------------------------------------------------------

async function meyMcpGetAccount(): Promise<MeyMcpToolResult> {
  return meyMcpText(await data.meyMcpGetAccount(meyMcpCtx().userId));
}

const getBoardSchema = z.object({ day: daySchema.optional() });

async function meyMcpGetBoard(input: unknown): Promise<MeyMcpToolResult> {
  const { day } = getBoardSchema.parse(input);
  return meyMcpText(await data.meyMcpGetBoard(meyMcpCtx().userId, day ?? meyMcpToday(meyMcpCtx().timezone)));
}

const setStatusSchema = z.object({
  element: elementSchema,
  status: z.enum(["off", "done"]),
  note: z.string().default(""),
  day: daySchema.optional(),
});

async function meyMcpSetStatus(input: unknown): Promise<MeyMcpToolResult> {
  const { element, status, note, day } = setStatusSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetBoardStatus(
      meyMcpCtx().userId,
      element,
      day ?? meyMcpToday(meyMcpCtx().timezone),
      status,
      note,
      meyMcpCtx().timezone,
    ),
  );
}

const historySchema = z.object({ from: daySchema.optional(), to: daySchema.optional() });

async function meyMcpGetHistory(input: unknown): Promise<MeyMcpToolResult> {
  const { from, to } = historySchema.parse(input);
  const end = to ?? meyMcpToday(meyMcpCtx().timezone);
  const start = from ?? meyMcpDaysBefore(end, 32);
  return meyMcpText(await data.meyMcpGetHistory(meyMcpCtx().userId, start, end));
}

const getSetsSchema = z.object({ element: elementSchema, day: daySchema.optional() });

async function meyMcpGetExerciseSets(input: unknown): Promise<MeyMcpToolResult> {
  const { element, day } = getSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpGetExerciseSets(meyMcpCtx().userId, element, day ?? meyMcpToday(meyMcpCtx().timezone)),
  );
}

const setSetsSchema = z.object({
  element: elementSchema,
  day: daySchema.optional(),
  sets: z.array(
    z.object({ exercise: z.string(), amount: amountSchema, verdict: verdictSchema }),
  ),
});

async function meyMcpSetExerciseSets(input: unknown): Promise<MeyMcpToolResult> {
  const { element, day, sets } = setSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetExerciseSets(meyMcpCtx().userId, element, day ?? meyMcpToday(meyMcpCtx().timezone), sets),
  );
}

const getConfigSchema = z.object({ element: elementSchema });

async function meyMcpGetExerciseConfig(input: unknown): Promise<MeyMcpToolResult> {
  const { element } = getConfigSchema.parse(input);
  return meyMcpText(await data.meyMcpGetExerciseConfig(meyMcpCtx().userId, element));
}

const setExerciseConfigSchema = z.object({
  element: elementSchema,
  target_exercise: z.string(),
  target_amount: z.number().nullable().optional(),
  exercises: z.array(z.object({ name: z.string(), unit: z.string() })),
});

async function meyMcpSetExerciseConfig(input: unknown): Promise<MeyMcpToolResult> {
  const { element, target_exercise, target_amount, exercises } = setExerciseConfigSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetExerciseConfig(meyMcpCtx().userId, element, {
      target_exercise,
      target_amount: target_amount ?? null,
      exercises,
    }),
  );
}

async function meyMcpGetReadSets(input: unknown): Promise<MeyMcpToolResult> {
  const { element, day } = getSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpGetReadSets(meyMcpCtx().userId, element, day ?? meyMcpToday(meyMcpCtx().timezone)),
  );
}

async function meyMcpSetReadSets(input: unknown): Promise<MeyMcpToolResult> {
  const { element, day, sets } = setSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetReadSets(meyMcpCtx().userId, element, day ?? meyMcpToday(meyMcpCtx().timezone), sets),
  );
}

async function meyMcpGetReadConfig(input: unknown): Promise<MeyMcpToolResult> {
  const { element } = getConfigSchema.parse(input);
  return meyMcpText(await data.meyMcpGetReadConfig(meyMcpCtx().userId, element));
}

const setReadConfigSchema = z.object({
  element: elementSchema,
  target_unit: z.string(),
  target_amount: z.number().nullable().optional(),
  books: z.array(z.string()),
});

async function meyMcpSetReadConfig(input: unknown): Promise<MeyMcpToolResult> {
  const { element, target_unit, target_amount, books } = setReadConfigSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetReadConfig(meyMcpCtx().userId, element, {
      target_unit,
      target_amount: target_amount ?? null,
      books,
    }),
  );
}

const listJournalsSchema = z.object({
  day: daySchema.optional(),
  eye: elementSchema.optional(),
  limit: z.number().int().min(1).max(99).optional(),
});

async function meyMcpListJournals(input: unknown): Promise<MeyMcpToolResult> {
  const filter = listJournalsSchema.parse(input);
  return meyMcpText(await data.meyMcpListJournals(meyMcpCtx().userId, filter));
}

const idSchema = z.object({ id: z.string().min(1) });

async function meyMcpGetJournal(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText(await data.meyMcpGetJournal(meyMcpCtx().userId, id));
}

const journalSchema = z.object({
  title: z.string().default(""),
  eye: elementSchema,
  day: daySchema.optional(),
  content: z.string().default(""),
});

async function meyMcpCreateJournal(input: unknown): Promise<MeyMcpToolResult> {
  const { title, eye, day, content } = journalSchema.parse(input);
  return meyMcpText(
    await data.meyMcpCreateJournal(meyMcpCtx().userId, {
      title,
      eye,
      day: day ?? meyMcpToday(meyMcpCtx().timezone),
      content,
    }),
  );
}

const updateJournalSchema = journalSchema.extend({ id: z.string().min(1) });

async function meyMcpUpdateJournal(input: unknown): Promise<MeyMcpToolResult> {
  const { id, title, eye, day, content } = updateJournalSchema.parse(input);
  const existing = await data.meyMcpGetJournal(meyMcpCtx().userId, id);
  if (!existing) return meyMcpText({ error: "Journal not found." });
  return meyMcpText(
    await data.meyMcpUpdateJournal(meyMcpCtx().userId, id, {
      title,
      eye,
      day: day ?? existing.day,
      content,
    }),
  );
}

async function meyMcpDeleteJournal(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText({ deleted: await data.meyMcpDeleteJournal(meyMcpCtx().userId, id) });
}

const mandalaSchema = z.object({
  title: z.string().default(""),
  type: z.enum(["sun", "lightning", "way"]),
  words: z.record(elementSchema, z.string()).optional(),
});

async function meyMcpListMandalas(): Promise<MeyMcpToolResult> {
  return meyMcpText(await data.meyMcpListMandalas(meyMcpCtx().userId));
}

async function meyMcpGetMandala(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText(await data.meyMcpGetMandala(meyMcpCtx().userId, id));
}

async function meyMcpCreateMandala(input: unknown): Promise<MeyMcpToolResult> {
  const { title, type, words } = mandalaSchema.parse(input);
  return meyMcpText(await data.meyMcpCreateMandala(meyMcpCtx().userId, { title, type, words: words ?? {} }));
}

const updateMandalaSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  type: z.enum(["sun", "lightning", "way"]).optional(),
  words: z.record(elementSchema, z.string()).optional(),
});

async function meyMcpUpdateMandala(input: unknown): Promise<MeyMcpToolResult> {
  const { id, title, type, words } = updateMandalaSchema.parse(input);
  return meyMcpText(await data.meyMcpUpdateMandala(meyMcpCtx().userId, id, { title, type, words }));
}

async function meyMcpDeleteMandala(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText({ deleted: await data.meyMcpDeleteMandala(meyMcpCtx().userId, id) });
}

const seatSchema = z.object({ seat: z.string().min(1) });

async function meyMcpGetSeatState(input: unknown): Promise<MeyMcpToolResult> {
  const { seat } = seatSchema.parse(input);
  return meyMcpText(await data.meyMcpGetSeatState(meyMcpCtx().userId, seat));
}

const setSeatSchema = z.object({
  seat: z.string().min(1),
  patch: z.record(z.string(), z.unknown()),
});

async function meyMcpSetSeatState(input: unknown): Promise<MeyMcpToolResult> {
  const { seat, patch } = setSeatSchema.parse(input);
  return meyMcpText(await data.meyMcpSetSeatState(meyMcpCtx().userId, seat, patch));
}

// ---------------------------------------------------------------------------
// Quest scripts + manifestations — AI-authored quests. Scripts are data
// interpreted by the cloud evaluator at runtime; creating a quest needs no
// deploy. Validate before saving; node completions converge bound parts.
// ---------------------------------------------------------------------------

const bonusMarkSchema = z.object({ element: elementSchema, points: z.number().int().min(0) });

const questPartInputSchema = z.object({
  name: z.string(),
  manifestationId: z.string().nullable().optional(),
  bonusMarks: z.array(bonusMarkSchema).optional(),
});

async function meyMcpGetQuestScriptGrammar(): Promise<MeyMcpToolResult> {
  return meyMcpText({ version: QUEST_SCRIPT_VERSION, grammar: QUEST_SCRIPT_GRAMMAR });
}

const validateScriptSchema = z.object({ script: z.string() });

async function meyMcpValidateQuestScript(input: unknown): Promise<MeyMcpToolResult> {
  const { script } = validateScriptSchema.parse(input);
  const parsed = parseQuestScript(script);
  return meyMcpText({ ok: parsed.ok, version: parsed.version, rules: parsed.rules.length, errors: parsed.errors });
}

async function meyMcpListQuests(): Promise<MeyMcpToolResult> {
  return meyMcpText(await questData.meyMcpListQuests(meyMcpCtx().userId));
}

async function meyMcpGetQuest(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText((await questData.meyMcpGetQuest(meyMcpCtx().userId, id)) ?? { error: "Quest not found." });
}

const createQuestSchema = z.object({
  name: z.string(),
  description: z.string().default(""),
  multi: z.boolean().default(false),
  primaryEye: elementSchema.default("sun"),
  bonusMarks: z.array(bonusMarkSchema).default([]),
  script: z.string().default(""),
  parts: z.array(questPartInputSchema).default([]),
});

async function meyMcpCreateQuest(input: unknown): Promise<MeyMcpToolResult> {
  const quest = createQuestSchema.parse(input);
  const parsed = parseQuestScript(quest.script);
  if (!parsed.ok) return meyMcpText({ error: "Invalid quest script.", errors: parsed.errors });
  return meyMcpText(await questData.meyMcpCreateQuest(meyMcpCtx().userId, quest));
}

const updateQuestSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  description: z.string().optional(),
  multi: z.boolean().optional(),
  primaryEye: elementSchema.optional(),
  bonusMarks: z.array(bonusMarkSchema).optional(),
  script: z.string().optional(),
  status: z.enum(["backlog", "active", "completed"]).optional(),
  parts: z.array(questPartInputSchema).optional(),
});

async function meyMcpUpdateQuest(input: unknown): Promise<MeyMcpToolResult> {
  const { id, ...patch } = updateQuestSchema.parse(input);
  if (patch.script != null) {
    const parsed = parseQuestScript(patch.script);
    if (!parsed.ok) return meyMcpText({ error: "Invalid quest script.", errors: parsed.errors });
  }
  return meyMcpText((await questData.meyMcpUpdateQuest(meyMcpCtx().userId, id, patch)) ?? { error: "Quest not found." });
}

async function meyMcpDeleteQuest(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText({ deleted: await questData.meyMcpDeleteQuest(meyMcpCtx().userId, id) });
}

const questPartSchema = z.object({ questId: z.string().min(1), partId: z.string().min(1) });

async function meyMcpCompleteQuestPart(input: unknown): Promise<MeyMcpToolResult> {
  const { questId, partId } = questPartSchema.parse(input);
  return meyMcpText(
    (await questData.meyMcpCompleteQuestPart(meyMcpCtx().userId, questId, partId, meyMcpCtx().timezone)) ?? {
      error: "Quest or part not found.",
    },
  );
}

async function meyMcpUncompleteQuestPart(input: unknown): Promise<MeyMcpToolResult> {
  const { questId, partId } = questPartSchema.parse(input);
  return meyMcpText(
    (await questData.meyMcpUncompleteQuestPart(meyMcpCtx().userId, questId, partId, meyMcpCtx().timezone)) ?? { error: "Quest or part not found." },
  );
}

const questIdOnlySchema = z.object({ questId: z.string().min(1) });

async function meyMcpCompleteQuest(input: unknown): Promise<MeyMcpToolResult> {
  const { questId } = questIdOnlySchema.parse(input);
  return meyMcpText(
    (await questData.meyMcpCompleteQuest(meyMcpCtx().userId, questId, meyMcpCtx().timezone)) ?? { error: "Quest not found." },
  );
}

async function meyMcpUncompleteQuest(input: unknown): Promise<MeyMcpToolResult> {
  const { questId } = questIdOnlySchema.parse(input);
  return meyMcpText(
    (await questData.meyMcpUncompleteQuest(meyMcpCtx().userId, questId, meyMcpCtx().timezone)) ?? { error: "Quest not found." },
  );
}

async function meyMcpListRecipes(): Promise<MeyMcpToolResult> {
  return meyMcpText(questData.meyMcpListRecipes());
}

const instantiateSchema = z.object({
  recipeId: z.string().min(1),
  params: z.record(z.string(), z.string()).optional(),
  questId: z.string().min(1).optional(),
  partName: z.string().optional(),
  partBonusMarks: z.array(bonusMarkSchema).optional(),
});

async function meyMcpInstantiateManifestation(input: unknown): Promise<MeyMcpToolResult> {
  const body = instantiateSchema.parse(input);
  return meyMcpText(await questData.meyMcpInstantiateManifestation(meyMcpCtx().userId, body));
}

async function meyMcpListManifestations(): Promise<MeyMcpToolResult> {
  return meyMcpText(await questData.meyMcpListManifestations(meyMcpCtx().userId));
}

async function meyMcpGetManifestation(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText((await questData.meyMcpGetManifestation(meyMcpCtx().userId, id)) ?? { error: "Manifestation not found." });
}

const setManifestNodeSchema = z.object({
  id: z.string().min(1),
  nodeId: z.string().min(1),
  mode: z.enum(["completed", "mystery", "clear"]),
});

async function meyMcpSetManifestationNode(input: unknown): Promise<MeyMcpToolResult> {
  const { id, nodeId, mode } = setManifestNodeSchema.parse(input);
  return meyMcpText(
    (await questData.meyMcpSetManifestationNode(meyMcpCtx().userId, id, nodeId, mode, meyMcpCtx().timezone)) ?? {
      error: "Manifestation not found.",
    },
  );
}

const setManifestParamsSchema = z.object({
  id: z.string().min(1),
  params: z.record(z.string(), z.string()),
});

async function meyMcpSetManifestationParams(input: unknown): Promise<MeyMcpToolResult> {
  const { id, params } = setManifestParamsSchema.parse(input);
  return meyMcpText(
    (await questData.meyMcpSetManifestationParams(meyMcpCtx().userId, id, params)) ?? { error: "Manifestation not found." },
  );
}

async function meyMcpDeleteManifestation(input: unknown): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText({ deleted: await questData.meyMcpDeleteManifestation(meyMcpCtx().userId, id) });
}

// ---------------------------------------------------------------------------
// Registration — one line per tool, name first. Empty schemas are explicit:
// the executor's calling convention stays uniform across every tool.
// ---------------------------------------------------------------------------

export function meyMcpRegisterTools(server: { registerTool: MeyMcpRegisterTool }): void {
  const emptySchema = z.object({});
  server.registerTool(
    "get_account",
    { description: "The MeyAvatar account this connection acts as — id, email, joined.", inputSchema: emptySchema },
    () => meyMcpGetAccount(),
  );
  server.registerTool(
    "get_transcend_board",
    { description: "The Transcend board for a day (today by default) — per-eye status and note. Missing eyes are off. A day's score is done eyes plus banked bonus points; the grade scale lives in these server instructions.", inputSchema: getBoardSchema },
    (input) => meyMcpGetBoard(input),
  );
  server.registerTool(
    "set_transcend_status",
    { description: "Mark an eye done or off on the Transcend board for a day (today by default), with an optional note.", inputSchema: setStatusSchema },
    (input) => meyMcpSetStatus(input),
  );
  server.registerTool(
    "get_transcend_history",
    { description: "The board's history over a day range (default: the last 33 days) — statuses and notes per eye per day.", inputSchema: historySchema },
    (input) => meyMcpGetHistory(input),
  );
  server.registerTool(
    "get_transcend_exercise_sets",
    { description: "The per-day exercise log for an eye — sets with exercise, amount and verdict.", inputSchema: getSetsSchema },
    (input) => meyMcpGetExerciseSets(input),
  );
  server.registerTool(
    "set_transcend_exercise_sets",
    { description: "Replace the per-day exercise log for an eye with the given sets, in order.", inputSchema: setSetsSchema },
    (input) => meyMcpSetExerciseSets(input),
  );
  server.registerTool(
    "get_transcend_exercise_config",
    { description: "An eye's exercise config — target exercise, target amount and the exercise list. Null until customized.", inputSchema: getConfigSchema },
    (input) => meyMcpGetExerciseConfig(input),
  );
  server.registerTool(
    "set_transcend_exercise_config",
    { description: "Set an eye's exercise config — target exercise, target amount and the exercise list.", inputSchema: setExerciseConfigSchema },
    (input) => meyMcpSetExerciseConfig(input),
  );
  server.registerTool(
    "get_transcend_read_sets",
    { description: "The per-day reading log for an eye — sets with book, amount and verdict.", inputSchema: getSetsSchema },
    (input) => meyMcpGetReadSets(input),
  );
  server.registerTool(
    "set_transcend_read_sets",
    { description: "Replace the per-day reading log for an eye with the given sets, in order.", inputSchema: setSetsSchema },
    (input) => meyMcpSetReadSets(input),
  );
  server.registerTool(
    "get_transcend_read_config",
    { description: "An eye's reading config — target unit, target amount and the book list. Null until customized.", inputSchema: getConfigSchema },
    (input) => meyMcpGetReadConfig(input),
  );
  server.registerTool(
    "set_transcend_read_config",
    { description: "Set an eye's reading config — target unit, target amount and the book list.", inputSchema: setReadConfigSchema },
    (input) => meyMcpSetReadConfig(input),
  );
  server.registerTool(
    "list_journals",
    { description: "Enlighten journal entries, newest first — optional day, eye and limit filters.", inputSchema: listJournalsSchema },
    (input) => meyMcpListJournals(input),
  );
  server.registerTool(
    "get_journal",
    { description: "One enlighten journal entry by id — title, day, eye and markdown body.", inputSchema: idSchema },
    (input) => meyMcpGetJournal(input),
  );
  server.registerTool(
    "create_journal",
    { description: "Write a new enlighten journal entry — title, eye, day (today by default) and markdown body.", inputSchema: journalSchema },
    (input) => meyMcpCreateJournal(input),
  );
  server.registerTool(
    "update_journal",
    { description: "Update an enlighten journal entry — title, eye, day and markdown body.", inputSchema: updateJournalSchema },
    (input) => meyMcpUpdateJournal(input),
  );
  server.registerTool(
    "delete_journal",
    { description: "Delete an enlighten journal entry by id.", inputSchema: idSchema },
    (input) => meyMcpDeleteJournal(input),
  );
  server.registerTool(
    "list_mandalas",
    { description: "Enlighten mandalas, newest first — title, type (sun, lightning or way) and the per-eye words.", inputSchema: emptySchema },
    () => meyMcpListMandalas(),
  );
  server.registerTool(
    "get_mandala",
    { description: "One mandala by id — title, type and the per-eye words.", inputSchema: idSchema },
    (input) => meyMcpGetMandala(input),
  );
  server.registerTool(
    "create_mandala",
    { description: "Create a mandala — title, type (sun, lightning or way) and optional per-eye bottom-tag words.", inputSchema: mandalaSchema },
    (input) => meyMcpCreateMandala(input),
  );
  server.registerTool(
    "update_mandala",
    { description: "Update a mandala — title, type and per-eye words, whichever are given.", inputSchema: updateMandalaSchema },
    (input) => meyMcpUpdateMandala(input),
  );
  server.registerTool(
    "delete_mandala",
    { description: "Delete a mandala by id.", inputSchema: idSchema },
    (input) => meyMcpDeleteMandala(input),
  );
  server.registerTool(
    "get_seat_state",
    { description: "One seat's stored state — an open JSON object, or null when the seat has none.", inputSchema: seatSchema },
    (input) => meyMcpGetSeatState(input),
  );
  server.registerTool(
    "create_bug_report",
    {
      description:
        "File a bug report into the user's bug report table. Use whenever the user reports a bug, error, or broken behaviour in chat — especially development/laptop issues while the laptop subagent is offline: route the report here instead of only describing it in text, then confirm it was filed.",
      inputSchema: z.object({
        title: z.string().min(1).describe("Short bug summary."),
        details: z.string().optional().describe("What happened, steps, expected vs actual."),
        context: z.record(z.string(), z.unknown()).optional().describe("Free-form context: session, route, error text, laptop reachability."),
      }),
    },
    async (args) => {
      const { title, details, context } = z
        .object({
          title: z.string().min(1),
          details: z.string().optional(),
          context: z.record(z.string(), z.unknown()).optional(),
        })
        .parse(args);
      return meyMcpText(await data.meyMcpCreateBugReport(meyMcpCtx().userId, { title, details, context }));
    },
  );
  server.registerTool(
    "list_bug_reports",
    { description: "Bug reports filed for this account, newest first.", inputSchema: z.object({ limit: z.number().int().min(1).max(99).optional() }) },
    async (args) => {
      const { limit } = z.object({ limit: z.number().int().min(1).max(99).optional() }).parse(args);
      return meyMcpText(await data.meyMcpListBugReports(meyMcpCtx().userId, limit ?? 20));
    },
  );
  server.registerTool(
    "update_bug_report_status",
    {
      description:
        "Mark a bug report not_yet_completed or completed, recording WHERE completion was verified: environment 'dev' when fixed and checked locally, 'production' only once deployed and verified live (required when marking completed). Update environment dev -> production after a deploy is verified so future sessions know what is live and what still needs to ship.",
      inputSchema: z.object({
        id: z.string().min(1),
        status: z.enum(["not_yet_completed", "completed"]),
        environment: z.enum(["dev", "production"]).optional(),
      }),
    },
    async (args) => {
      const { id, status, environment } = z
        .object({
          id: z.string().min(1),
          status: z.enum(["not_yet_completed", "completed"]),
          environment: z.enum(["dev", "production"]).optional(),
        })
        .parse(args);
      try {
        const updated = await data.meyMcpUpdateBugReportStatus(meyMcpCtx().userId, id, status, environment ?? null);
        return meyMcpText(updated ?? { error: "Bug report not found." });
      } catch (error) {
        return meyMcpText({ error: error instanceof Error ? error.message : "Update failed." });
      }
    },
  );
  server.registerTool(
    "set_seat_state",
    { description: "Merge a patch into one seat's stored state.", inputSchema: setSeatSchema },
    (input) => meyMcpSetSeatState(input),
  );
  server.registerTool(
    "get_quest_script_grammar",
    { description: "The quest-script DSL spec — events, variables, actions, threshold semantics and worked examples. Read this before authoring any quest script.", inputSchema: emptySchema },
    () => meyMcpGetQuestScriptGrammar(),
  );
  server.registerTool(
    "validate_quest_script",
    { description: "Parse-check a quest script without saving — returns ok, rule count, and line-numbered errors.", inputSchema: validateScriptSchema },
    (input) => meyMcpValidateQuestScript(input),
  );
  server.registerTool(
    "list_quests",
    { description: "All quests for this account — parts, bound manifestations, script text and engine state, newest first.", inputSchema: emptySchema },
    () => meyMcpListQuests(),
  );
  server.registerTool(
    "get_quest",
    { description: "One quest by id — full row including its script and part↔manifestation bindings.", inputSchema: idSchema },
    (input) => meyMcpGetQuest(input),
  );
  server.registerTool(
    "create_quest",
    { description: "Create a quest (backlog). The script is validated first and rejected if invalid. Multi quests take parts (each may bind a manifestationId); single quests take bonusMarks. Scripts run in the cloud evaluator at runtime — no deploy needed.", inputSchema: createQuestSchema },
    (input) => meyMcpCreateQuest(input),
  );
  server.registerTool(
    "update_quest",
    { description: "Update a quest — any fields given replace the row's (script revalidated when present).", inputSchema: updateQuestSchema },
    (input) => meyMcpUpdateQuest(input),
  );
  server.registerTool(
    "delete_quest",
    { description: "Delete a quest and its banked awards.", inputSchema: idSchema },
    (input) => meyMcpDeleteQuest(input),
  );
  server.registerTool(
    "complete_quest",
    { description: "Complete a single quest for today — marks the primary eye done and banks its bonus (idempotent per day where applicable). Repeatable daily quests stay active.", inputSchema: questIdOnlySchema },
    (input) => meyMcpCompleteQuest(input),
  );
  server.registerTool(
    "uncomplete_quest",
    { description: "Undo today's single-quest completion and retract its banked bonus for today. Repeatable daily quests stay active.", inputSchema: questIdOnlySchema },
    (input) => meyMcpUncompleteQuest(input),
  );
  server.registerTool(
    "complete_quest_part",
    { description: "Manually complete one part of a multi quest — marks the primary eye done and banks the part bonus. Bound parts also complete their manifestation's root, so the completion survives cloud evaluation.", inputSchema: questPartSchema },
    (input) => meyMcpCompleteQuestPart(input),
  );
  server.registerTool(
    "uncomplete_quest_part",
    { description: "Reopen one part of a multi quest and retract its banked bonus.", inputSchema: questPartSchema },
    (input) => meyMcpUncompleteQuestPart(input),
  );
  server.registerTool(
    "list_manifestation_recipes",
    { description: "The manifestation recipes (parameterized graph templates) with their param fields and node labels.", inputSchema: emptySchema },
    () => meyMcpListRecipes(),
  );
  server.registerTool(
    "instantiate_manifestation",
    { description: "Mint a manifestation from a recipe with params substituted into labels. Pass questId to auto-add a bound part to that quest (with partBonusMarks).", inputSchema: instantiateSchema },
    (input) => meyMcpInstantiateManifestation(input),
  );
  server.registerTool(
    "list_manifestations",
    { description: "All manifestations for this account — graphs, params and node states, newest first.", inputSchema: emptySchema },
    () => meyMcpListManifestations(),
  );
  server.registerTool(
    "get_manifestation",
    { description: "One manifestation by id — graph with per-node completed/mystery states.", inputSchema: idSchema },
    (input) => meyMcpGetManifestation(input),
  );
  server.registerTool(
    "set_manifestation_node",
    { description: "Set a node's mode (completed | mystery | clear). Completing the root triggers cloud quest evaluation immediately — bound parts complete, eyes mark, awards bank.", inputSchema: setManifestNodeSchema },
    (input) => meyMcpSetManifestationNode(input),
  );
  server.registerTool(
    "set_manifestation_params",
    { description: "Edit an instance's params — labels re-render from the recipe template, node states survive.", inputSchema: setManifestParamsSchema },
    (input) => meyMcpSetManifestationParams(input),
  );
  server.registerTool(
    "delete_manifestation",
    { description: "Delete a manifestation by id.", inputSchema: idSchema },
    (input) => meyMcpDeleteManifestation(input),
  );
}
