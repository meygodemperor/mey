/**
 * MeyAvatar MCP tools — the account, addressable by any agent. Every tool
 * runs against the access token's user through `data.ts`; elements validate
 * against the kit's gateway list, so the board's vocabulary is never
 * duplicated here. The handler's `extra` carries the user id and the
 * consent-time timezone, which makes "today" the board's 3am-shifted day.
 */
import { z } from "zod";
import { GATEWAY_ELEMENTS, type MeyGatewayElement } from "@meymatrix/ui";
import * as data from "./data";
import { MEY_MCP_DAY_PATTERN, meyMcpDaysBefore, meyMcpToday } from "./day";

export interface MeyMcpCtx {
  userId: string;
  timezone: string | null;
}

type MeyMcpToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

type MeyMcpRegisterTool = (
  name: string,
  spec: { title?: string; description: string; inputSchema?: unknown },
  handler: (args: unknown, ctx: unknown) => Promise<MeyMcpToolResult>,
) => unknown;

const elementSchema = z.enum(
  [...GATEWAY_ELEMENTS] as unknown as [MeyGatewayElement, ...MeyGatewayElement[]],
);
const daySchema = z.string().regex(MEY_MCP_DAY_PATTERN);
const amountSchema = z.union([z.string(), z.number()]).nullable().optional();
const verdictSchema = z.enum(["yes", "no"]).nullable().optional();

function meyMcpCtxOf(ctx: unknown): MeyMcpCtx {
  const extra =
    (ctx as { http?: { authInfo?: { extra?: { userId?: unknown; timezone?: unknown } } } })?.http
      ?.authInfo?.extra ?? {};
  const userId = typeof extra.userId === "string" ? extra.userId : "";
  if (!userId) throw new Error("[meyavatar/mcp] unauthenticated tool context");
  return {
    userId,
    timezone: typeof extra.timezone === "string" && extra.timezone ? extra.timezone : null,
  };
}

function meyMcpText(value: unknown): MeyMcpToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

// ---------------------------------------------------------------------------
// Tool handlers — parse, resolve the user, act, answer with JSON text.
// ---------------------------------------------------------------------------

async function meyMcpGetAccount(_input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  return meyMcpText(await data.meyMcpGetAccount(ctx.userId));
}

const getBoardSchema = z.object({ day: daySchema.optional() });

async function meyMcpGetBoard(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { day } = getBoardSchema.parse(input);
  return meyMcpText(await data.meyMcpGetBoard(ctx.userId, day ?? meyMcpToday(ctx.timezone)));
}

const setStatusSchema = z.object({
  element: elementSchema,
  status: z.enum(["off", "done"]),
  note: z.string().default(""),
  day: daySchema.optional(),
});

async function meyMcpSetStatus(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, status, note, day } = setStatusSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetBoardStatus(ctx.userId, element, day ?? meyMcpToday(ctx.timezone), status, note),
  );
}

const historySchema = z.object({ from: daySchema.optional(), to: daySchema.optional() });

async function meyMcpGetHistory(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { from, to } = historySchema.parse(input);
  const end = to ?? meyMcpToday(ctx.timezone);
  const start = from ?? meyMcpDaysBefore(end, 32);
  return meyMcpText(await data.meyMcpGetHistory(ctx.userId, start, end));
}

const getSetsSchema = z.object({ element: elementSchema, day: daySchema.optional() });

async function meyMcpGetExerciseSets(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, day } = getSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpGetExerciseSets(ctx.userId, element, day ?? meyMcpToday(ctx.timezone)),
  );
}

const setSetsSchema = z.object({
  element: elementSchema,
  day: daySchema.optional(),
  sets: z.array(
    z.object({ exercise: z.string(), amount: amountSchema, verdict: verdictSchema }),
  ),
});

async function meyMcpSetExerciseSets(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, day, sets } = setSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetExerciseSets(ctx.userId, element, day ?? meyMcpToday(ctx.timezone), sets),
  );
}

const getConfigSchema = z.object({ element: elementSchema });

async function meyMcpGetExerciseConfig(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element } = getConfigSchema.parse(input);
  return meyMcpText(await data.meyMcpGetExerciseConfig(ctx.userId, element));
}

const setExerciseConfigSchema = z.object({
  element: elementSchema,
  target_exercise: z.string(),
  target_amount: z.number().nullable().optional(),
  exercises: z.array(z.object({ name: z.string(), unit: z.string() })),
});

async function meyMcpSetExerciseConfig(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, target_exercise, target_amount, exercises } = setExerciseConfigSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetExerciseConfig(ctx.userId, element, {
      target_exercise,
      target_amount: target_amount ?? null,
      exercises,
    }),
  );
}

async function meyMcpGetReadSets(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, day } = getSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpGetReadSets(ctx.userId, element, day ?? meyMcpToday(ctx.timezone)),
  );
}

async function meyMcpSetReadSets(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, day, sets } = setSetsSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetReadSets(ctx.userId, element, day ?? meyMcpToday(ctx.timezone), sets),
  );
}

async function meyMcpGetReadConfig(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element } = getConfigSchema.parse(input);
  return meyMcpText(await data.meyMcpGetReadConfig(ctx.userId, element));
}

const setReadConfigSchema = z.object({
  element: elementSchema,
  target_unit: z.string(),
  target_amount: z.number().nullable().optional(),
  books: z.array(z.string()),
});

async function meyMcpSetReadConfig(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { element, target_unit, target_amount, books } = setReadConfigSchema.parse(input);
  return meyMcpText(
    await data.meyMcpSetReadConfig(ctx.userId, element, {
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

async function meyMcpListJournals(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const filter = listJournalsSchema.parse(input);
  return meyMcpText(await data.meyMcpListJournals(ctx.userId, filter));
}

const idSchema = z.object({ id: z.string().min(1) });

async function meyMcpGetJournal(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText(await data.meyMcpGetJournal(ctx.userId, id));
}

const journalSchema = z.object({
  title: z.string().default(""),
  eye: elementSchema,
  day: daySchema.optional(),
  content: z.string().default(""),
});

async function meyMcpCreateJournal(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { title, eye, day, content } = journalSchema.parse(input);
  return meyMcpText(
    await data.meyMcpCreateJournal(ctx.userId, {
      title,
      eye,
      day: day ?? meyMcpToday(ctx.timezone),
      content,
    }),
  );
}

const updateJournalSchema = journalSchema.extend({ id: z.string().min(1) });

async function meyMcpUpdateJournal(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { id, title, eye, day, content } = updateJournalSchema.parse(input);
  const existing = await data.meyMcpGetJournal(ctx.userId, id);
  if (!existing) return meyMcpText({ error: "Journal not found." });
  return meyMcpText(
    await data.meyMcpUpdateJournal(ctx.userId, id, {
      title,
      eye,
      day: day ?? existing.day,
      content,
    }),
  );
}

async function meyMcpDeleteJournal(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText({ deleted: await data.meyMcpDeleteJournal(ctx.userId, id) });
}

const mandalaSchema = z.object({
  title: z.string().default(""),
  type: z.enum(["sun", "lightning", "way"]),
  words: z.record(elementSchema, z.string()).optional(),
});

async function meyMcpListMandalas(_input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  return meyMcpText(await data.meyMcpListMandalas(ctx.userId));
}

async function meyMcpGetMandala(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText(await data.meyMcpGetMandala(ctx.userId, id));
}

async function meyMcpCreateMandala(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { title, type, words } = mandalaSchema.parse(input);
  return meyMcpText(await data.meyMcpCreateMandala(ctx.userId, { title, type, words: words ?? {} }));
}

const updateMandalaSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  type: z.enum(["sun", "lightning", "way"]).optional(),
  words: z.record(elementSchema, z.string()).optional(),
});

async function meyMcpUpdateMandala(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { id, title, type, words } = updateMandalaSchema.parse(input);
  return meyMcpText(await data.meyMcpUpdateMandala(ctx.userId, id, { title, type, words }));
}

async function meyMcpDeleteMandala(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { id } = idSchema.parse(input);
  return meyMcpText({ deleted: await data.meyMcpDeleteMandala(ctx.userId, id) });
}

const seatSchema = z.object({ seat: z.string().min(1) });

async function meyMcpGetSeatState(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { seat } = seatSchema.parse(input);
  return meyMcpText(await data.meyMcpGetSeatState(ctx.userId, seat));
}

const setSeatSchema = z.object({
  seat: z.string().min(1),
  patch: z.record(z.string(), z.unknown()),
});

async function meyMcpSetSeatState(input: unknown, ctx: MeyMcpCtx): Promise<MeyMcpToolResult> {
  const { seat, patch } = setSeatSchema.parse(input);
  return meyMcpText(await data.meyMcpSetSeatState(ctx.userId, seat, patch));
}

// ---------------------------------------------------------------------------
// Registration — one line per tool, name first.
// ---------------------------------------------------------------------------

export function meyMcpRegisterTools(server: { registerTool: MeyMcpRegisterTool }): void {
  server.registerTool(
    "get_account",
    { description: "The MeyAvatar account this connection acts as — id, email, joined." },
    (_input, ctx) => meyMcpGetAccount(_input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_transcend_board",
    { description: "The Transcend board for a day (today by default) — per-eye status and note. Missing eyes are off." },
    (input, ctx) => meyMcpGetBoard(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "set_transcend_status",
    { description: "Mark an eye done or off on the Transcend board for a day (today by default), with an optional note." },
    (input, ctx) => meyMcpSetStatus(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_transcend_history",
    { description: "The board's history over a day range (default: the last 33 days) — statuses and notes per eye per day." },
    (input, ctx) => meyMcpGetHistory(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_transcend_exercise_sets",
    { description: "The per-day exercise log for an eye — sets with exercise, amount and verdict." },
    (input, ctx) => meyMcpGetExerciseSets(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "set_transcend_exercise_sets",
    { description: "Replace the per-day exercise log for an eye with the given sets, in order." },
    (input, ctx) => meyMcpSetExerciseSets(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_transcend_exercise_config",
    { description: "An eye's exercise config — target exercise, target amount and the exercise list. Null until customized." },
    (input, ctx) => meyMcpGetExerciseConfig(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "set_transcend_exercise_config",
    { description: "Set an eye's exercise config — target exercise, target amount and the exercise list." },
    (input, ctx) => meyMcpSetExerciseConfig(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_transcend_read_sets",
    { description: "The per-day reading log for an eye — sets with book, amount and verdict." },
    (input, ctx) => meyMcpGetReadSets(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "set_transcend_read_sets",
    { description: "Replace the per-day reading log for an eye with the given sets, in order." },
    (input, ctx) => meyMcpSetReadSets(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_transcend_read_config",
    { description: "An eye's reading config — target unit, target amount and the book list. Null until customized." },
    (input, ctx) => meyMcpGetReadConfig(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "set_transcend_read_config",
    { description: "Set an eye's reading config — target unit, target amount and the book list." },
    (input, ctx) => meyMcpSetReadConfig(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "list_journals",
    { description: "Enlighten journal entries, newest first — optional day, eye and limit filters." },
    (input, ctx) => meyMcpListJournals(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_journal",
    { description: "One enlighten journal entry by id — title, day, eye and markdown body." },
    (input, ctx) => meyMcpGetJournal(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "create_journal",
    { description: "Write a new enlighten journal entry — title, eye, day (today by default) and markdown body." },
    (input, ctx) => meyMcpCreateJournal(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "update_journal",
    { description: "Update an enlighten journal entry — title, eye, day and markdown body." },
    (input, ctx) => meyMcpUpdateJournal(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "delete_journal",
    { description: "Delete an enlighten journal entry by id." },
    (input, ctx) => meyMcpDeleteJournal(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "list_mandalas",
    { description: "Enlighten mandalas, newest first — title, type (sun, lightning or way) and the per-eye words." },
    (input, ctx) => meyMcpListMandalas(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_mandala",
    { description: "One mandala by id — title, type and the per-eye words." },
    (input, ctx) => meyMcpGetMandala(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "create_mandala",
    { description: "Create a mandala — title, type (sun, lightning or way) and optional per-eye bottom-tag words." },
    (input, ctx) => meyMcpCreateMandala(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "update_mandala",
    { description: "Update a mandala — title, type and per-eye words, whichever are given." },
    (input, ctx) => meyMcpUpdateMandala(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "delete_mandala",
    { description: "Delete a mandala by id." },
    (input, ctx) => meyMcpDeleteMandala(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "get_seat_state",
    { description: "One seat's stored state — an open JSON object, or null when the seat has none." },
    (input, ctx) => meyMcpGetSeatState(input, meyMcpCtxOf(ctx)),
  );
  server.registerTool(
    "set_seat_state",
    { description: "Merge a patch into one seat's stored state." },
    (input, ctx) => meyMcpSetSeatState(input, meyMcpCtxOf(ctx)),
  );
}
