#!/usr/bin/env node
/**
 * fleet-activity — PC-side activity watcher (runs ONLY on the citadel PC).
 *
 * The wake daemon's LRU clock must count *work*, not just browser visits:
 * when an agent edits an app's sources (landing on fleet nodes via
 * mutagen within ~1s), that app is by definition in active use and must
 * never be the eviction victim. This watcher polls source mtimes in the
 * citadel tree (app src dirs + meymatrix kit dirs — a kit edit touches
 * every slug) and POSTs a heartbeat to the wake daemon's /touch/<slug>
 * endpoint (debounced 30s per slug). Installed as the meyfleet-activity
 * systemd user unit on the citadel node only.
 */
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set(["node_modules", ".next", "dist", "build", ".turbo", ".git"]);
const POLL_MS = 5000;
const TOUCH_DEBOUNCE_MS = 30000;

const apps = readFileSync(join(root, "scripts/fleet.tsv"), "utf8")
  .split("\n").filter((l) => l && !l.startsWith("#"))
  .map((l) => { const [key, dir] = l.split("\t"); return { slug: key, dir: join(root, dir) }; })
  .filter((a) => existsSync(a.dir));
const kitDir = join(root, "meymatrix");

function maxMtime(dir) {
  let max = 0;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try { entries = readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) stack.push(join(cur, e.name)); }
      else if (e.isFile()) { try { max = Math.max(max, statSync(join(cur, e.name)).mtimeMs); } catch { /* raced deletion */ } }
    }
  }
  return max;
}

function touch(slug) {
  execFile("ssh", ["-o", "ConnectTimeout=8", "vps", `curl -s -m 5 -X POST http://127.0.0.1:8311/touch/${slug} >/dev/null`],
    (err) => { if (err) console.log(`[fleet-activity] touch ${slug} failed: ${err.message}`); });
}

const state = new Map();      // slug -> last seen max mtime
const lastTouch = new Map();  // slug -> ts of last heartbeat sent
/* Keep the mutagen daemon alive: it died silently once (Dec 18) and sync
 * stopped until something invoked it. A `sync list` every sweep revives
 * the daemon and lets sessions reconnect their betas automatically. */
function keepMutagenAlive() {
  execFile("mutagen", ["sync", "list"], { timeout: 15000 }, () => {});
}
function sweep(first = false) {
  keepMutagenAlive();
  const kitMtime = existsSync(kitDir) ? maxMtime(kitDir) : 0;
  for (const app of apps) {
    const m = Math.max(maxMtime(app.dir), kitMtime);
    const prev = state.get(app.slug);
    state.set(app.slug, m);
    if (first || (prev !== undefined && m > prev)) {
      const now = Date.now();
      if (now - (lastTouch.get(app.slug) || 0) >= TOUCH_DEBOUNCE_MS) {
        lastTouch.set(app.slug, now);
        touch(app.slug);
        console.log(`[fleet-activity] ${app.slug} active (mtime ${new Date(m).toISOString()})`);
      }
    }
  }
}
sweep(true);
setInterval(sweep, POLL_MS);
console.log(`[fleet-activity] watching ${apps.length} apps + kit (poll ${POLL_MS}ms)`);
