#!/usr/bin/env node
/**
 * Seed-UUID preflight — every app shares ONE Supabase project, so the
 * fixed auth UUIDs in each app's `scripts/seed-auth.mjs` must be unique
 * across the whole citadel tree. Two apps seeding the same UUID collide
 * on the shared `auth.users` table (the second seed silently links the
 * wrong profile, or fails mid-script).
 *
 * Run: `node scripts/check-seed-uuids.mjs` — exits non-zero on any
 * duplicate UUID (across files, or twice in one file). Also wired into
 * scripts/check-routes.mjs as an error-level gate. Allocate per-app
 * unique prefixes (e.g. MeyHero 7777…/8888…) and run this before adding
 * a new seed-auth.mjs.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const UUID_RE =
  /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g;
const IGNORED_DIRS = new Set(["node_modules", ".next", ".deploy", ".vercel", ".turbo", ".git"]);

/** Every `…/scripts/seed-auth.mjs` under root (build/dependency dirs skipped). */
export function findSeedAuthFiles(root) {
  const out = [];
  function walk(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (!IGNORED_DIRS.has(e.name)) walk(join(dir, e.name));
      } else if (e.name === "seed-auth.mjs") {
        const parts = relative(root, join(dir, e.name)).split(sep);
        if (parts[parts.length - 2] === "scripts") out.push(join(dir, e.name));
      }
    }
  }
  if (existsSync(root)) walk(root);
  return out.sort();
}

/**
 * Scan all seed-auth.mjs files for fixed UUIDs.
 * Returns { files, total, duplicates: [{ uuid, locations: ["<rel>:<line>", …] }] }.
 */
export function findSeedUuidDuplicates(root) {
  const files = findSeedAuthFiles(root);
  const seen = new Map(); // uuid(lower) -> locations[]
  let total = 0;
  for (const file of files) {
    const rel = relative(root, file);
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      for (const m of line.matchAll(UUID_RE)) {
        total++;
        const uuid = m[0].toLowerCase();
        const locations = seen.get(uuid) ?? [];
        locations.push(`${rel}:${i + 1}`);
        seen.set(uuid, locations);
      }
    });
  }
  const duplicates = [...seen.entries()]
    .filter(([, locations]) => locations.length > 1)
    .map(([uuid, locations]) => ({ uuid, locations }))
    .sort((a, b) => a.uuid.localeCompare(b.uuid));
  return { files, total, duplicates };
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const { files, total, duplicates } = findSeedUuidDuplicates(root);
  if (files.length === 0) {
    console.error("✗ check-seed-uuids found 0 seed-auth.mjs files — walk is broken.");
    process.exit(1);
  }
  if (duplicates.length > 0) {
    console.error(
      `✗ ${duplicates.length} duplicate seed UUID(s) across the shared Supabase project:`,
    );
    for (const d of duplicates) {
      console.error(`  ${d.uuid} appears ${d.locations.length}×: ${d.locations.join(", ")}`);
    }
    console.error("Allocate a per-app unique prefix and re-run — see mey-supabase skill.");
    process.exit(1);
  }
  console.log(
    `✓ no duplicate seed UUIDs (${total} fixed UUIDs across ${files.length} seed-auth.mjs file(s)).`,
  );
}
