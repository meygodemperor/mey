import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { loadCharacterState } from "@/foundry/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NAME_RE = /^[a-z0-9][a-z0-9-_]*$/i;

export function appDir(): string {
  return process.cwd();
}

export function isValidName(name: string): boolean {
  return NAME_RE.test(name) && !name.includes("..");
}

// Phase E: validation/migration lives in @/foundry/validate —
// the route executes v2 only; v1 files migrate on load.

/** Latest harness iteration for a character, if any renders exist. */
async function latestShots(name: string) {
  const shotsRoot = join(appDir(), "shots", name);
  let iters: string[] = [];
  try {
    iters = (await readdir(shotsRoot)).sort().reverse();
  } catch {
    return null;
  }
  for (const iter of iters) {
    try {
      const manifest = JSON.parse(
        await readFile(join(shotsRoot, iter, "manifest.json"), "utf8"),
      ) as { angles?: string[] };
      const angles = manifest.angles?.length
        ? manifest.angles
        : ["front", "side", "back", "three-quarter"];
      return { iter, angles };
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * GET /api/character/<name>
 * The agentic designer's contract: characters/<name>/state.json is the
 * single source of truth both the agent and the viewport read.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ name: string }> },
) {
  const { name } = await ctx.params;
  if (!isValidName(name)) {
    return NextResponse.json({ error: "invalid character name" }, { status: 400 });
  }
  let raw: string;
  try {
    raw = await readFile(
      join(appDir(), "characters", name, "state.json"),
      "utf8",
    );
  } catch {
    return NextResponse.json({ error: "character not found" }, { status: 404 });
  }
  let character;
  try {
    character = loadCharacterState(JSON.parse(raw) as unknown);
  } catch (err) {
    return NextResponse.json(
      { error: `state.json invalid: ${err instanceof Error ? err.message : String(err)}` },
      { status: 422 },
    );
  }
  const shots = await latestShots(name);
  return NextResponse.json({ character, shots });
}
