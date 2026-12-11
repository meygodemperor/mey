#!/usr/bin/env node
/**
 * Install MeyAvatar-modelled seat wiring into an EXISTING app —
 * the standalone twin of `new-app.mjs --seat` for apps scaffolded
 * without it.
 *
 *   node scripts/add-seat.mjs <app-dir> [--theme <pack>]
 *
 * <app-dir> is relative to the citadel root or absolute (e.g.
 * `meyheroix`). Installs (never overwriting — existing files are
 * skipped with a note, so re-runs are safe):
 *   - src/proxy.ts guard, src/lib/auth.ts
 *   - src/app/auth/callback + /auth/google routes
 *   - /login + /signup pages and src/components/auth/AuthForm.tsx
 *   - src/lib/demo-seats.ts + scripts/seed-auth.mjs (demo auth users)
 *   - src/lib/board-types.ts (client-safe types stub)
 *   - guarded prefixes + seat-first startUrl in src/lib/pwa.ts
 *     (only while its guarded list is still the empty template list)
 *   - src/components/AppSeatNav.tsx from templates/app if absent
 *   - seat AppShell + /dashboard stub only when absent (an existing
 *     AppShell is left untouched — mount AppSeatNav in its nav slot
 *     by hand to seat an already-themed shell)
 *
 * The display name and theme pack are detected from the app
 * (src/lib/site.ts SITE.name, then package.json; AppShell's theme=,
 * then porcelain) — pass --theme to override detection.
 * Does NOT run pnpm install — the template deps (@meymatrix/auth,
 * @meymatrix/supabase) must already be present.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { installSeat } from "./seat-install.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const args = process.argv.slice(2);
const dirArg = args.find((a) => !a.startsWith("--"));
if (!dirArg || args.includes("--help") || args.includes("-h")) {
  console.error("usage: node scripts/add-seat.mjs <app-dir> [--theme <pack>]");
  process.exit(dirArg ? 0 : 1);
}
const dest = resolve(root, dirArg);
if (!existsSync(join(dest, "package.json"))) {
  console.error(`✗ ${dirArg}/ has no package.json — refusing to install seats into a non-app directory.`);
  process.exit(1);
}

function detectDisplay() {
  const sitePath = join(dest, "src/lib/site.ts");
  if (existsSync(sitePath)) {
    const m = readFileSync(sitePath, "utf8").match(/name:\s*"(Mey[A-Za-z0-9]+)"/);
    if (m) return m[1];
  }
  try {
    const pkg = JSON.parse(readFileSync(join(dest, "package.json"), "utf8"));
    const scoped = String(pkg.name ?? "").match(/^@mey([a-z0-9-]+)\/app$/);
    if (scoped) return `Mey${scoped[1].split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("")}`;
    const bare = String(pkg.name ?? "").match(/^mey([a-z0-9-]+)$/);
    if (bare) return `Mey${bare[1].split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("")}`;
  } catch { /* fall through */ }
  const base = dest.split("/").pop() ?? "";
  const m = base.match(/^mey([a-z0-9-]+)$/);
  if (m) return `Mey${m[1].split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("")}`;
  console.error(`✗ cannot detect the app display name from ${dirArg}/ (src/lib/site.ts, package.json, or a mey<slug> dir name) — refusing to guess.`);
  process.exit(1);
}

function detectTheme() {
  if (args.includes("--theme")) {
    const t = args[args.indexOf("--theme") + 1];
    if (!t) { console.error("✗ --theme needs a pack name."); process.exit(1); }
    return t;
  }
  const shellPath = join(dest, "src/components/AppShell.tsx");
  if (existsSync(shellPath)) {
    const m = readFileSync(shellPath, "utf8").match(/theme="([^"]+)"/);
    if (m) return m[1];
  }
  return "porcelain";
}

const display = detectDisplay();
const themeArg = detectTheme();
const { installed, skipped } = installSeat({ dest, root, display, themeArg });
console.log(`✓ add-seat: ${display} at ${dirArg}/ (theme ${themeArg}) — installed ${installed.length}, skipped ${skipped.length} (already present).`);
if (skipped.length) console.log(`  skipped: ${skipped.join(", ")}`);
console.log("  next: fill AppSeatNav hrefs/labels, seed demo users (node scripts/seed-auth.mjs), expand both guarded lists together.");
