/**
 * MeyAvatar AI delegation MCP — attached to the PRIMARY OpenCode instance
 * (phase 0 runbook) so the primary agent can run the laptop OpenCode as a
 * subagent. The primary is the only intended caller; auth is a shared
 * bearer secret (`MEY_AI_TOOLS_SECRET`) held by the primary host env and
 * this server — never in the browser, never in the repo.
 */
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { MeyAiUpstreamError, meyAiDelegateToLaptop } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function meyAiToolsAuthorized(request: Request): boolean {
  const secret = process.env.MEY_AI_TOOLS_SECRET?.trim() ?? "";
  if (!secret) return false;
  const bearer = request.headers.get("authorization")?.split(" ")[1] ?? "";
  const given = Buffer.from(bearer);
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const taskSchema = z.object({
  task: z.string().min(1).describe("The coding task for the laptop subagent, in the /mey repo."),
  context: z.string().optional().describe("Optional extra context from the primary session."),
});

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "delegate_to_laptop",
      {
        description:
          "Run a DEVELOPMENT task on the user's laptop OpenCode (repo /mey) as a subagent and return its summary. Use ONLY for development work routed here by the user — bug fixes, features, code changes, repo checks. In-app data work (board, journals, mandalas, recipes, seat state) belongs to the MeyAvatar MCP on the primary, never here. If the laptop is off, this errors: tell the user plainly and do what you can in-app instead.",
        inputSchema: taskSchema,
      },
      async (args) => {
        const { task, context } = taskSchema.parse(args);
        try {
          const result = await meyAiDelegateToLaptop(context ? `${task}\n\nContext from the primary session: ${context}` : task);
          return {
            content: [{
              type: "text" as const,
              text: JSON.stringify(
                result.timedOut
                  ? { timedOut: true, laptopSessionID: result.laptopSessionID, summary: result.summary, images: result.images }
                  : { laptopSessionID: result.laptopSessionID, summary: result.summary, images: result.images },
                null,
                2,
              ),
            }],
          };
        } catch (error) {
          const message = error instanceof MeyAiUpstreamError ? error.message : "The laptop subagent could not be reached.";
          return { content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }], isError: true };
        }
      },
    );
  },
  {
    serverInfo: { name: "meyavatar-ai-delegate", version: "0.1.0" },
    instructions:
      "Delegation surface for the MeyAvatar AI primary. Routing law: in-app work (MeyAvatar data via the MeyAvatar MCP) stays on the primary; development work (bug fixes, features, code) routes to delegate_to_laptop, which runs the laptop OpenCode as a subagent in /mey and returns its summary — the user's visible session always stays on the primary. Git push/deploy still needs the risky-action permission flow — never delegate a push silently.",
  },
);

export async function GET(request: Request) {
  if (!process.env.MEY_AI_TOOLS_SECRET?.trim()) {
    return NextResponse.json({ error: "Delegation MCP is not configured on the server yet." }, { status: 503 });
  }
  if (!meyAiToolsAuthorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return handler(request);
}

export async function POST(request: Request) {
  if (!process.env.MEY_AI_TOOLS_SECRET?.trim()) {
    return NextResponse.json({ error: "Delegation MCP is not configured on the server yet." }, { status: 503 });
  }
  if (!meyAiToolsAuthorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return handler(request);
}

export async function DELETE(request: Request) {
  if (!meyAiToolsAuthorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return handler(request);
}
