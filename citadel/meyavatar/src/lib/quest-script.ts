/**
 * Quest scripts — the tiny DSL quests carry as data (rows, not code), so an
 * AI can author quests in production over MCP and the cloud engine — plus
 * any client that mirrors it — interprets them at runtime with no redeploy.
 *
 * Pure by contract: zero imports, so this file runs unchanged in the PWA
 * bundle, Node tests, and the MCP server route. The evaluator lives in
 * `quest-engine.ts` (also pure); applying actions is the server's job.
 */

export const QUEST_SCRIPT_VERSION = 1;

export const QUEST_SCRIPT_EVENTS = ["transcend.changed", "manifestation.completed"] as const;
export type MeyQuestScriptEventName = (typeof QUEST_SCRIPT_EVENTS)[number];

export const QUEST_SCRIPT_ACTIONS = [
  "complete-part",
  "complete-quest",
  "award",
  "mark-eye",
  "set-threshold",
] as const;

export const QUEST_SCRIPT_OPS = [">", ">=", "<", "<=", "=", "!="] as const;

export const QUEST_SCRIPT_VARS = [
  "score.today",
  "score.todayRaw",
  "score.yesterday",
  "score.yesterdayRaw",
  "score.margin",
  "threshold",
  "quest.partsDone",
  "quest.partsTotal",
  "event.element",
  "event.status",
  "event.day",
  "event.recipeId",
  "event.manifestationId",
] as const;

/** Board eyes a script may mark — the twelve gateway eyes. */
export const QUEST_SCRIPT_EYES = [
  "wheel",
  "fire",
  "air",
  "earth",
  "water",
  "cross",
  "sky",
  "sun",
  "lightning",
  "abyss",
  "shadow",
  "tree",
] as const;

export interface MeyQuestScriptCondition {
  left: string;
  op: string;
  /** Raw right-hand side: a var name, a number, or a bare/quoted string. */
  right: string;
  rightIsVar: boolean;
  line: number;
}

export interface MeyQuestScriptAction {
  name: string;
  args: string[];
  line: number;
}

export interface MeyQuestScriptRule {
  line: number;
  event: string;
  when?: MeyQuestScriptCondition;
  actions: MeyQuestScriptAction[];
}

export interface MeyQuestScriptError {
  line: number;
  message: string;
}

export interface MeyQuestScriptParse {
  version: number;
  rules: MeyQuestScriptRule[];
  errors: MeyQuestScriptError[];
  ok: boolean;
}

interface Token {
  text: string;
  quoted: boolean;
}

/** Split a line on whitespace, keeping double-quoted runs as one token. */
function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < line.length) {
    while (i < line.length && /\s/.test(line[i])) i += 1;
    if (i >= line.length) break;
    if (line[i] === '"') {
      const end = line.indexOf('"', i + 1);
      const stop = end === -1 ? line.length : end;
      tokens.push({ text: line.slice(i + 1, stop), quoted: true });
      i = end === -1 ? line.length : end + 1;
    } else {
      let j = i;
      while (j < line.length && !/\s/.test(line[j])) j += 1;
      tokens.push({ text: line.slice(i, j), quoted: false });
      i = j;
    }
  }
  return tokens;
}

/** Cut an inline ` # comment` that is not inside quotes. */
function stripInlineComment(line: string): string {
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === '"') inQuotes = !inQuotes;
    if (line[i] === "#" && !inQuotes && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function isNumberToken(token: Token): boolean {
  return !token.quoted && /^-?\d+(\.\d+)?$/.test(token.text);
}

/**
 * Parse a quest script. Never throws — every problem lands in `errors`
 * with its 1-based line number, so authors (human or AI) can iterate.
 */
export function parseQuestScript(text: string): MeyQuestScriptParse {
  const errors: MeyQuestScriptError[] = [];
  const rules: MeyQuestScriptRule[] = [];
  let version = QUEST_SCRIPT_VERSION;
  let current: MeyQuestScriptRule | null = null;

  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const lineNo = index + 1;
    // Version headers may be comment-shaped (`# quest-script v1`) — sniff
    // them on the untouched line before comment stripping eats them.
    const untouched = lines[index].trim();
    const raw = stripInlineComment(lines[index]).trim();
    if (raw === "" && untouched === "") continue;

    const versionMatch = /^#?\s*version\s+(\d+)\s*$/i.exec(untouched) ??
      /^#?\s*quest-script\s+v(\d+)\s*$/i.exec(untouched) ??
      /^#?\s*version\s+(\d+)\s*$/i.exec(raw) ??
      /^quest-script\s+v(\d+)\s*$/i.exec(raw);
    if (versionMatch) {
      version = Number(versionMatch[1]);
      if (version !== QUEST_SCRIPT_VERSION) {
        errors.push({
          line: lineNo,
          message: `Unsupported script version ${version} — this engine speaks v${QUEST_SCRIPT_VERSION}.`,
        });
      }
      continue;
    }
    if (raw === "") continue;

    const tokens = tokenize(raw);
    const head = tokens[0]?.text ?? "";

    if (head === "on") {
      const event = tokens[1]?.text ?? "";
      if (tokens.length !== 2) {
        errors.push({ line: lineNo, message: "`on` takes exactly one event name." });
      }
      if (!(QUEST_SCRIPT_EVENTS as readonly string[]).includes(event)) {
        errors.push({
          line: lineNo,
          message: `Unknown event "${event}". Events: ${QUEST_SCRIPT_EVENTS.join(", ")}.`,
        });
      }
      current = { line: lineNo, event, actions: [] };
      rules.push(current);
      continue;
    }

    if (head === "when") {
      if (!current) {
        errors.push({ line: lineNo, message: "`when` must follow an `on` line." });
        continue;
      }
      if (tokens.length !== 4) {
        errors.push({ line: lineNo, message: "`when` shape is: when <var> <op> <var|number|\"text\">." });
        continue;
      }
      const [, left, op, right] = tokens;
      if (!(QUEST_SCRIPT_VARS as readonly string[]).includes(left.text)) {
        errors.push({ line: lineNo, message: `Unknown variable "${left.text}".` });
      }
      if (!(QUEST_SCRIPT_OPS as readonly string[]).includes(op.text)) {
        errors.push({ line: lineNo, message: `Unknown operator "${op.text}". Ops: ${QUEST_SCRIPT_OPS.join(" ")}.` });
      }
      const rightIsVar =
        !right.quoted &&
        !isNumberToken(right) &&
        (QUEST_SCRIPT_VARS as readonly string[]).includes(right.text);
      if (!right.quoted && !isNumberToken(right) && !rightIsVar) {
        errors.push({
          line: lineNo,
          message: `Right side "${right.text}" is not a variable, number, or quoted string.`,
        });
      }
      current.when = {
        left: left.text,
        op: op.text,
        right: right.text,
        rightIsVar,
        line: lineNo,
      };
      continue;
    }

    if (head === "do") {
      if (!current) {
        errors.push({ line: lineNo, message: "`do` must follow an `on` line." });
        continue;
      }
      const action = tokens[1]?.text ?? "";
      const args = tokens.slice(2).map((t) => t.text);
      if (!(QUEST_SCRIPT_ACTIONS as readonly string[]).includes(action)) {
        errors.push({
          line: lineNo,
          message: `Unknown action "${action}". Actions: ${QUEST_SCRIPT_ACTIONS.join(", ")}.`,
        });
      }
      if (action === "award") {
        const points = Number(args[0]);
        if (args.length !== 2 || !Number.isInteger(points) || points < 0) {
          errors.push({ line: lineNo, message: "`award` shape is: do award <points> <once|once-per-day|while-holds>." });
        } else if (!["once", "once-per-day", "while-holds"].includes(args[1])) {
          errors.push({ line: lineNo, message: `Unknown award mode "${args[1]}" — once, once-per-day, or while-holds.` });
        }
      }
      if (action === "mark-eye") {
        if (args.length !== 1 || !(QUEST_SCRIPT_EYES as readonly string[]).includes(args[0])) {
          errors.push({ line: lineNo, message: `\`mark-eye\` takes one board eye: ${QUEST_SCRIPT_EYES.join(", ")}.` });
        }
      }
      if (action === "complete-part" && args.length > 1) {
        errors.push({ line: lineNo, message: "`complete-part` takes at most one argument (a part or manifestation id)." });
      }
      if (action === "set-threshold" && args.length !== 1) {
        errors.push({ line: lineNo, message: "`set-threshold` takes one variable or number." });
      }
      current.actions.push({ name: action, args, line: lineNo });
      continue;
    }

    errors.push({
      line: lineNo,
      message: `Unknown directive "${head}". Lines start with on / when / do (# comments allowed).`,
    });
  }

  return { version, rules, errors, ok: errors.length === 0 };
}

/** The full authoring spec — served verbatim over MCP (`get_quest_script_grammar`). */
export const QUEST_SCRIPT_GRAMMAR = `MeyAvatar quest scripts — v${QUEST_SCRIPT_VERSION}

A quest script is plain text stored on the quest row. The cloud evaluator
interprets it at runtime, so new quests and scripts go live with no deploy.
Scripts are evaluated against current row state (never a live event stream),
and every action is idempotent: evaluating twice pays once.

FORMAT (one rule per block, in order)

  # comment lines start with #
  on <event>
    when <variable> <op> <variable | number | "string">     (optional, max one)
    do <action> [args]                                        (one or more)

EVENTS
  transcend.changed       — the daily board changed (any eye toggled)
  manifestation.completed — a manifestation's root node completed (evaluated
                            per manifestation, completed or not, so parts
                            bound to one converge both ways)

VARIABLES
  score.today         board dones + ALL banked bonus points today
  score.todayRaw      today WITHOUT this quest's own script awards
  score.yesterday     yesterday, all-in
  score.yesterdayRaw  yesterday without this quest's own script awards
  score.margin        score.todayRaw - threshold
  threshold           this quest's rolling bar (see THRESHOLD below)
  quest.partsDone     parts currently done
  quest.partsTotal    total parts
  event.element       eye that changed (transcend.changed contexts)
  event.status        done | off
  event.day           day key YYYY-MM-DD (3am device-local)
  event.recipeId      manifestation recipe (manifestation contexts)
  event.manifestationId  the manifestation in context

OPERATORS  >  >=  <  <=  =  !=     (numbers compare numerically; "=" also
matches strings exactly)

ACTIONS
  do complete-part                 complete the part bound to
                                   event.manifestationId (converges: if that
                                   manifestation's root is not completed, the
                                   part reopens and its award retracts)
  do complete-part <partId>        complete a part by id (manual target)
  do complete-quest                complete the quest itself
  do award <n> once                bank n points once, ever (idempotent)
  do award <n> once-per-day        bank n points once per day
  do award <n> while-holds         bank n points ONLY while the rule holds —
                                   retracts the same day if it stops holding
  do mark-eye <eye>                mark a board eye done today
                                   (wheel fire air earth water cross sky sun
                                    lightning abyss shadow tree)
  do set-threshold <var|number>    record a pending bar for day close;
                                   normally unnecessary (see THRESHOLD)

THRESHOLD (quests whose script mentions it)
  Starts at yesterday's raw score when first evaluated. Each day close:
  if that day's raw score beat the bar, the bar becomes that score;
  otherwise the bar drops by 1 (never below 0). So a winning streak ratchets
  up, and failing days count the bar down one per day. Blank days (no rows)
  simply fail and decay. Use score.todayRaw > threshold to detect a win.

EXAMPLES

  # Christmas Gifts — one part per gift manifestation
  on manifestation.completed
    when event.recipeId = "christmas-gift"
    do complete-part event.manifestationId

  # Microtranscendents — +1 standing bonus while today beats the bar
  on transcend.changed
    when score.todayRaw > threshold
    do award 1 while-holds

RULES OF THE ROAD
- Unknown events, variables, or actions are parse errors — validate with
  \`validate_quest_script\` before saving; \`create_quest\` rejects bad scripts.
- Scripts never mark eyes off and never delete awards outside while-holds
  retraction / manifestation-bound part convergence.
- Keep scripts small and declarative; there is deliberately no eval.`;
