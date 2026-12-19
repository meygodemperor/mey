import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Disk bake-cache store (SYSTEM-FIXES F2.4). The render page POSTs
 * serialized geometry entries (content-hash keyed) here; they land
 * in shots/.bake-cache/store.json (gitignored via shots/) so a
 * foundry-renderd restart hydrates instead of rebuilding garments.
 * GET returns the whole store; POST merges entries (newest wins,
 * oldest dropped past caps). Best-effort by contract: the in-memory
 * cache always stands alone if this fails.
 */
const STORE_DIR = () => join(process.cwd(), "shots", ".bake-cache");
const STORE_FILE = () => join(STORE_DIR(), "store.json");
const MAX_ENTRIES = 512;
const MAX_BYTES = 48 * 1024 * 1024;
const CACHES = new Set(["decal", "ribbon"]);

type Entry = { cache: string; key: string; payload: Record<string, unknown> };

function validEntry(e: unknown): e is Entry {
  if (!e || typeof e !== "object") return false;
  const x = e as { cache?: unknown; key?: unknown; payload?: unknown };
  return (
    typeof x.cache === "string" &&
    CACHES.has(x.cache) &&
    typeof x.key === "string" &&
    x.key.length > 0 &&
    x.key.length <= 128 &&
    !!x.payload &&
    typeof x.payload === "object"
  );
}

async function readStore(): Promise<Entry[]> {
  try {
    const raw = JSON.parse(await readFile(STORE_FILE(), "utf8")) as { entries?: unknown };
    return Array.isArray(raw.entries) ? raw.entries.filter(validEntry) : [];
  } catch {
    return [];
  }
}

export async function GET() {
  return NextResponse.json({ version: 1, entries: await readStore() });
}

export async function POST(req: Request) {
  let incoming: { entries?: unknown };
  try {
    incoming = (await req.json()) as { entries?: unknown };
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const fresh = (Array.isArray(incoming?.entries) ? incoming.entries : []).filter(validEntry);
  if (!fresh.length) return NextResponse.json({ ok: true, stored: 0 });
  const merged = new Map<string, Entry>();
  for (const e of await readStore()) merged.set(`${e.cache}:${e.key}`, e);
  for (const e of fresh) merged.set(`${e.cache}:${e.key}`, e);
  let entries = [...merged.values()];
  // Caps: drop oldest-inserted first (Map preserves insertion order;
  // re-set keys keep their original slot — close enough for a cache).
  while (entries.length > MAX_ENTRIES) entries.shift();
  let body = JSON.stringify({ version: 1, entries });
  while (body.length > MAX_BYTES && entries.length > 64) {
    entries = entries.slice(Math.ceil(entries.length / 2));
    body = JSON.stringify({ version: 1, entries });
  }
  try {
    await mkdir(STORE_DIR(), { recursive: true });
    const tmp = `${STORE_FILE()}.tmp`;
    await writeFile(tmp, body);
    await rename(tmp, STORE_FILE());
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
  return NextResponse.json({ ok: true, stored: fresh.length, total: entries.length });
}
