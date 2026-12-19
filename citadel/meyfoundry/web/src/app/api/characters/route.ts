import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { normalizeBuiltHeroIndex } from "@/lib/built-heroes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NAME_RE = /^[a-z0-9][a-z0-9-_]*$/i;

function appDir(): string {
  return process.cwd();
}

/**
 * GET /api/characters
 * Read-only index of file-based heroes: every characters/<slug>/
 * directory holding a state.json (round-built heroes + test
 * fixtures; the `preset` flag marks the round-built ones the
 * editor's "Built heroes" section lists). Name/baseId are read
 * from the state file for the label only — full state loads via
 * GET /api/character/<slug> (v2 validation/migration there).
 */
export async function GET() {
  let slugs: string[] = [];
  try {
    slugs = await readdir(join(appDir(), "characters"));
  } catch {
    return NextResponse.json({ heroes: [] });
  }
  const rows: { slug: string; name?: unknown; baseId?: unknown }[] = [];
  for (const slug of slugs.sort()) {
    if (!NAME_RE.test(slug) || slug.includes("..")) continue;
    try {
      const raw = await readFile(
        join(appDir(), "characters", slug, "state.json"),
        "utf8",
      );
      const state = JSON.parse(raw) as { name?: unknown; baseId?: unknown };
      rows.push({ slug, name: state.name, baseId: state.baseId });
    } catch {
      continue; // no state.json (or unreadable) — not a built hero
    }
  }
  return NextResponse.json({ heroes: normalizeBuiltHeroIndex(rows) });
}
