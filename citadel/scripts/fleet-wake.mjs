#!/usr/bin/env node
/**
 * fleet-wake — on-demand starter for the Mey dev fleet (runs ON the vps).
 *
 * nginx auth_request target: before proxying https://dev.<app>.… the VPS
 * nginx subrequests GET /wake/<slug> here. Warm -> 200 "up" immediately.
 * Cold -> 200 "starting" immediately (nginx's 502 handling then serves the
 * self-refreshing "waking up…" page), while a background walker starts the
 * app on a healthy node. Placement is a FLEET POOL, decided at wake time:
 * every 30s the daemon probes each node (admin ssh); DOWN nodes are
 * excluded entirely, and a FULL node spills to the next healthy node with
 * room — eviction only if the whole fleet (15 slots) is full, always the
 * longest-untouched app. The registry's node column is a home preference,
 * honored when healthy with room, never an allocation. Overflow re-points
 * the app's per-app nginx conf at whichever node came up.
 *
 * Registry is re-read from the synced fleet.tsv per wake, so `fleet.mjs
 * move` applies without a restart; overflow homes persist in
 * ~/.config/meyfleet/wake-state.json and their nginx confs are re-applied
 * at boot. Idle shedding: FLEET_IDLE_STOP_HOURS>0 stops apps unvisited for
 * that long (default 0 = never; compute is ample).
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { connect as netConnect } from "node:net";
import { createServer as createHttpServer, get as httpGet } from "node:http";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.FLEET_WAKE_PORT || 8311);
const IDLE_STOP_MS = Number(process.env.FLEET_IDLE_STOP_HOURS || 0) * 3600_000;
/* Placement priority (owner-directed Dec 19): VPS first (wired, public,
 * zero tunnel latency), Pis for overflow, PC last. */
const NODE_ORDER = ["vps", "naspi", "chesspi", "citadel"];
/* Fleet-pool capacity: one pool of resident slots across all nodes
 * (FLEET_CAP); per-node HARD_CAPs are physical RAM safety rails only
 * (a Pi that holds more dev servers than its RAM melts — chesspi at 7,
 * Dec 17). Placement is spill-first: a full node never evicts when the
 * fleet has room elsewhere. Eviction happens ONLY when the whole fleet
 * is full, always longest-untouched first (idle >15min preferred).
 * PINNED apps are never victims (meyavatar must always be up). */
const HARD_CAP = { vps: 4, naspi: 5, chesspi: 5, citadel: 2 };
const FLEET_CAP = 15;
const PINNED = new Set(["meyavatar"]);
/* node -> admin ssh via its reverse tunnel (see fleet-node.mjs ADMIN_PORT) */
const NODE_SSH = {
  naspi:   { port: 2221, user: "will" },
  chesspi: { port: 2222, user: "pi" },
  citadel: { port: 2220, user: "annekin" },
};
const STATE_FILE = join(homedir(), ".config/meyfleet/wake-state.json");
mkdirSync(dirname(STATE_FILE), { recursive: true });
/* Per-node known_hosts: every node's admin tunnel lands on 127.0.0.1:<port>
 * with a DIFFERENT host key — a shared file would conflict. accept-new
 * trusts on first contact (the tunnel itself is already authenticated). */
function sshArgs(node) {
  const ssh = NODE_SSH[node];
  if (!ssh) return null;
  return ["-p", String(ssh.port), "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
    "-o", "StrictHostKeyChecking=accept-new",
    "-o", `UserKnownHostsFile=${join(homedir(), `.config/meyfleet/known_hosts-${node}`)}`,
    `${ssh.user}@127.0.0.1`];
}
const CONF = (slug) => `/etc/nginx/conf.d/fleet-${slug}.conf`;

function rows() {
  try {
    return readFileSync(join(root, "scripts/fleet.tsv"), "utf8")
      .split("\n").filter((l) => l && !l.startsWith("#"))
      .map((l) => { const [key, dir, node, port, tunnel, fqdn] = l.split("\t"); return { key, dir, node, port: Number(port), fqdn }; });
  } catch { return []; }
}
function slotPort(slug, node) {
  const idx = rows().findIndex((r) => r.key === slug);
  return 13100 + idx * 4 + NODE_ORDER.indexOf(node);
}
function targetPort(row, node) { return node === "vps" ? row.port : slotPort(row.key, node); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function listeningOn(port, timeoutMs = 400) {
  return new Promise((resolve) => {
    const s = netConnect({ host: "127.0.0.1", port });
    let done = false;
    const finish = (v) => { if (!done) { done = true; s.destroy(); resolve(v); } };
    s.setTimeout(timeoutMs, () => finish(false));
    s.once("error", () => finish(false));
    s.once("connect", () => finish(true));
  });
}
/* HTTP-level readiness: a stale tunnel listener accepts TCP long after the
 * node behind it wedged (chesspi, Dec 17) — only an actual HTTP response
 * (any status) means the app is serving. */
function httpReady(port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const req = httpGet({ host: "127.0.0.1", port, path: "/", timeout: timeoutMs }, (res) => {
      res.resume();
      finish(true);
    });
    req.on("timeout", () => { req.destroy(); finish(false); });
    req.on("error", () => finish(false));
  });
}
function execFileP(file, args, timeout = 20000) {
  return new Promise((resolve) => execFile(file, args, { timeout }, (err) => resolve(!err)));
}
function execOut(file, args, timeout = 20000) {
  return new Promise((resolve) => execFile(file, args, { timeout }, (err, stdout) => resolve(err ? "" : (stdout || ""))));
}
async function runningOn(node) {
  let out = "";
  if (node === "vps") {
    out = await execOut("systemctl", ["--user", "list-units", "meydev@*", "--no-legend", "--plain", "--state=active", "--no-pager"]);
  } else {
    const args = sshArgs(node);
    if (!args) return [];
    out = await execOut("ssh", [...args, "systemctl --user list-units 'meydev@*' --no-legend --plain --state=active --no-pager 2>/dev/null"]);
  }
  return [...out.matchAll(/meydev@([\w-]+)\.service/g)].map((m) => m[1]);
}
async function startOnNode(row, node) {
  const unit = `meydev@${row.key}.service`;
  /* reset-failed first (idempotent): a unit left in failed state by an
   * earlier stop/exit must never block a walk revive (start-limit class). */
  if (node === "vps") {
    await execFileP("systemctl", ["--user", "reset-failed", unit]);
    return execFileP("systemctl", ["--user", "start", unit]);
  }
  const args = sshArgs(node);
  if (!args) return false;
  return execFileP("ssh", [...args, `systemctl --user reset-failed ${unit}; systemctl --user start ${unit}`]);
}
async function stopOnNode(row, node) {
  const unit = `meydev@${row.key}.service`;
  if (node === "vps") return execFileP("systemctl", ["--user", "stop", unit]);
  const args = sshArgs(node);
  if (!args) return false;
  return execFileP("ssh", [...args, "systemctl", "--user", "stop", unit]);
}
async function restartOnNode(row, node) {
  const unit = `meydev@${row.key}.service`;
  if (node === "vps") return execFileP("systemctl", ["--user", "restart", unit], 40000);
  const args = sshArgs(node);
  if (!args) return false;
  return execFileP("ssh", [...args, "systemctl", "--user", "restart", unit], 40000);
}
async function applyConf(row, node) {
  const port = targetPort(row, node);
  const file = CONF(row.key);
  if (!existsSync(file)) return false;
  const ok = await execFileP("sudo", ["sed", "-i", "-E",
    `s|server 127\\.0\\.0\\.1:[0-9]+;|server 127.0.0.1:${port};|`, file]);
  if (!ok) return false;
  if (!await execFileP("sudo", ["nginx", "-t"])) return false;
  return execFileP("sudo", ["systemctl", "reload", "nginx"]);
}

/* persistent overflow homes: slug -> node currently pointed at by nginx */
const home = new Map();
try {
  const saved = JSON.parse(readFileSync(STATE_FILE, "utf8"));
  for (const [slug, node] of Object.entries(saved)) home.set(slug, node);
} catch { /* first boot */ }
function saveHome() {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify(Object.fromEntries(home)));
  } catch { /* best-effort */ }
}
async function setHome(row, node) {
  if (home.get(row.key) !== node) {
    home.set(row.key, node);
    saveHome();
    const ok = await applyConf(row, node);
    console.log(`[fleet-wake] ${row.key} -> ${node} (nginx ${ok ? "re-pointed" : "re-point FAILED"})`);
  }
}
async function evictOne(slug, node, why) {
  const row = rows().find((r) => r.key === slug);
  const seen = lastSeen.get(slug) || 0;
  console.log(`[fleet-wake] LRU-evict ${slug} on ${node} (${why}, idle ${Math.round((Date.now() - seen) / 60000)}m)`);
  if (row) await stopOnNode(row, node);
  if (home.get(slug) === node) { home.delete(slug); saveHome(); }
  upUntil.delete(slug);
}
/* Fleet-wide running inventory (node -> slugs), probed in parallel. */
async function fleetRunning(nodes = NODE_ORDER) {
  const out = new Map();
  await Promise.all(nodes.map(async (n) => { out.set(n, await runningOn(n)); }));
  return out;
}
/* Longest-untouched victims across the pool; idle >15min preferred. */
function pickVictims(runningMap, excess) {
  const all = [];
  for (const [node, slugs] of runningMap) for (const slug of slugs) {
    if (!PINNED.has(slug) && !starting.has(slug)) all.push({ slug, node, seen: lastSeen.get(slug) || 0 });
  }
  all.sort((a, b) => a.seen - b.seen);
  const stale = all.filter((v) => Date.now() - v.seen > 900000);
  return (stale.length ? stale : all).slice(0, excess);
}
async function evictGlobalLRU(runningMap, excess) {
  for (const v of pickVictims(runningMap, excess)) await evictOne(v.slug, v.node, "fleet pool full");
}
function currentNode(row) { return home.get(row.key) || row.node; }

const lastSeen = new Map();
const upUntil = new Map();
const starting = new Map();
const walkState = new Map();   // slug -> { node, at } current walker position (for /starting page)
for (const r of rows()) lastSeen.set(r.key, Date.now());
/* re-apply persisted overflow homes after a daemon restart */
(async () => {
  for (const [slug, node] of home) {
    const row = rows().find((r) => r.key === slug);
    if (row) await applyConf(row, node);
  }
})();

/* Node health: probed every 30s via admin ssh (the vps is local-truth).
 * Down nodes are NEVER allocation targets — placement is decided at wake
 * time from whatever is actually up, never pre-allocated in the registry. */
const nodeHealth = new Map(NODE_ORDER.map((n) => [n, n === "vps"]));
async function probeNode(node) {
  if (node === "vps") return true;
  const args = sshArgs(node);
  if (!args) return false;
  return execFileP("ssh", [...args, "true"], 9000);
}
async function probeAll() {
  for (const node of NODE_ORDER) nodeHealth.set(node, await probeNode(node));
}
probeAll().catch(() => {});
setInterval(() => { probeAll().catch(() => {}); }, 30000).unref?.();

async function walk(slug) {
  const row = rows().find((r) => r.key === slug);
  if (!row) return false;
  const healthy = NODE_ORDER.filter((n) => nodeHealth.get(n));
  /* Citadel (owner PC) is NEVER a placement target (owner law Dec 21):
   * all dev service runs on the distributed fleet, not the owner's
   * machine. NODE_ORDER keeps citadel last for slotPort math only. */
  const pools = healthy.filter((n) => n !== "citadel");
  const pref = [...new Set([row.node, ...NODE_ORDER.filter((n) => n !== row.node)])].filter((n) => pools.includes(n));
  /* Pinned apps (meyavatar) live on their registry home permanently and
   * never spill (owner law Dec 20): candidates = home node only. */
  const pinnedPref = PINNED.has(slug) ? pref.filter((n) => n === row.node) : pref;
  /* Spill-first: only healthy nodes with a free slot are candidates. A full
   * home node spills to the next node with room — eviction happens ONLY
   * when the whole fleet pool is full (steady state: 13 apps, 15 slots). */
  const runningMap = await fleetRunning(pools);
  let roomy = pinnedPref.filter((n) => (runningMap.get(n)?.length || 0) < (HARD_CAP[n] ?? 99));
  if (!roomy.length) {
    console.log(`[fleet-wake] fleet pool full — evicting global LRU for ${slug}`);
    await evictGlobalLRU(runningMap, 1);
    roomy = pinnedPref.slice(0, 1);
  }
  for (const node of roomy) {
    walkState.set(slug, { node, at: Date.now() });
    const port = targetPort(row, node);
    if (await httpReady(port)) { await setHome(row, node); lastSeen.set(slug, Date.now()); return true; }
    console.log(`[fleet-wake] cold start ${slug} on ${node}`);
    const started = await startOnNode(row, node);
    /* Reachable node (ssh ok): full 150s first-compile grace (Dec 17 melt +
     * Dec 19 meyhero bounce lessons). Unreachable: ~3 polls then move on. */
    const deadline = Date.now() + (started ? 150000 : 20000);
    let polls = 0;
    while (Date.now() < deadline) {
      if (await httpReady(port, 2500)) {
        await setHome(row, node);
        lastSeen.set(slug, Date.now());
        console.log(`[fleet-wake] ${slug} up on ${node}`);
        return true;
      }
      polls++;
      if (!started && polls >= 3) break;
      await sleep(1500);
    }
    console.log(`[fleet-wake] ${slug} did not come up on ${node} — trying next with room`);
    if (PINNED.has(slug)) {
      /* Pinned apps have no next node (pinnedPref is home-only), so stopping
       * the failed copy frees nothing — and an explicit stop suppresses
       * Restart=always, turning a slow/wedged 150s poll miss into an
       * unbounded outage (2026-12-21 07:26: stopOnNode killed the pinned
       * meyavatar unit, down ~3h until the next request; repeated 11:40).
       * Restart instead: a running-but-unresponsive pinned unit gets
       * bounced and is never left stopped (never-off law, Dec 20). */
      console.log(`[fleet-wake] ${slug} is PINNED — restarting on ${node} instead of stopping (never-off law)`);
      await restartOnNode(row, node);
    } else {
      await stopOnNode(row, node); // free the failed copy: one compile at a time, no duplicate residencies for the sweep to fight
    }
  }
  return false;
}

/* 60s sweep: pool hygiene — kill duplicate residencies, enforce per-node
 * RAM rails + the fleet-total cap (LRU, >15min idle preferred; steady
 * state never fires: 13 apps in 15 slots), plus optional idle-stop. */
setInterval(async () => {
  const runningMap = await fleetRunning();
  const bySlug = new Map();
  for (const [node, slugs] of runningMap) for (const slug of slugs) {
    if (!bySlug.has(slug)) bySlug.set(slug, []);
    bySlug.get(slug).push(node);
  }
  for (const [slug, nodes] of bySlug) {
    if (nodes.length < 2) continue;
    if (starting.has(slug)) continue; // a walk is in flight and owns placement — never kill its compiles
    const row = rows().find((r) => r.key === slug);
    const homeNode = row ? currentNode(row) : nodes[0];
    const keep = nodes.includes(homeNode) ? homeNode : nodes[0];
    for (const n of nodes) if (n !== keep) await evictOne(slug, n, `duplicate — home is ${keep}`);
  }
  for (const node of NODE_ORDER) {
    const slugs = runningMap.get(node) || [];
    const cap = HARD_CAP[node] ?? 99;
    if (slugs.length <= cap) continue;
    const sorted = slugs.map((slug) => ({ slug, seen: lastSeen.get(slug) || 0 }))
      .filter((v) => !PINNED.has(v.slug) && !starting.has(v.slug)).sort((a, b) => a.seen - b.seen);
    const stale = sorted.filter((v) => Date.now() - v.seen > 900000);
    for (const v of (stale.length ? stale : sorted).slice(0, slugs.length - cap)) await evictOne(v.slug, node, `over hard cap ${cap}`);
  }
  const total = [...runningMap.values()].reduce((a, s) => a + s.length, 0);
  if (total > FLEET_CAP) await evictGlobalLRU(runningMap, total - FLEET_CAP);
  if (IDLE_STOP_MS > 0) {
    for (const row of rows()) {
      const node = currentNode(row);
      const seen = lastSeen.get(row.key) || 0;
      if (!PINNED.has(row.key) && Date.now() - seen > IDLE_STOP_MS && await httpReady(targetPort(row, node))) {
        console.log(`[fleet-wake] idle-stop ${row.key} on ${node} (unvisited ${Math.round((Date.now() - seen) / 60000)}m)`);
        await stopOnNode(row, node);
      }
    }
  }
}, 60000).unref?.();

process.on("uncaughtException", (e) => console.error("[fleet-wake] uncaughtException (survived):", e?.stack || e));
process.on("unhandledRejection", (e) => console.error("[fleet-wake] unhandledRejection (survived):", e?.stack || e));

const server = createHttpServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/health") { res.writeHead(200).end("ok\n"); return; }
  if (url.pathname === "/status") {
    /* The always-on fleet board (dev.meyempire.com): one lightweight page,
     * every dev hostname's app with its live state. Per-hostname cold
     * visits still get that app's own "waking up" placeholder via nginx. */
    const list = await Promise.all(rows().map(async (row) => {
      const node = currentNode(row);
      let up = Date.now() < (upUntil.get(row.key) || 0);
      if (!up && await httpReady(targetPort(row, node), 1200)) { upUntil.set(row.key, Date.now() + 2000); up = true; }
      return { row, node, state: up ? "online" : starting.has(row.key) ? "starting" : "offline" };
    }));
    const body = list.map(({ row, node, state }) =>
      `<tr><td><a href="https://${row.fqdn}/">${row.fqdn}</a></td><td>${node}</td><td class="s-${state}">${state}</td></tr>`).join("");
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="10">
<title>fleet board — dev.meyempire.com</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100dvh;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f7f3ea;color:#1c1913}
@media (prefers-color-scheme:dark){body{background:#171410;color:#f2ead9}}
main{max-width:44rem;margin:0 auto;padding:2.2rem 1.25rem 3rem}
h1{font-size:1.25rem;margin:0 0 .3rem;font-weight:650}
p.sub{margin:0 0 1.4rem;opacity:.7;line-height:1.5}
table{width:100%;border-collapse:collapse;font-size:.95rem}
td,th{padding:.55rem .4rem;border-bottom:1px solid rgba(128,110,60,.22);text-align:left}
a{color:inherit;text-decoration:none} a:hover{text-decoration:underline}
.s-online{color:#2e9e5b;font-weight:600}.s-starting{color:#c98a1b;font-weight:600}.s-offline{opacity:.55}
.foot{margin-top:1.6rem;font-size:.8rem;opacity:.5}
</style></head><body><main>
<h1>Mey dev fleet</h1>
<p class="sub">Every dev app, live. Cold apps show a “waking up” page and start on visit; the board refreshes itself.</p>
<table><tr><th>host</th><th>node</th><th>state</th></tr>
${body}
</table>
<p class="foot">dev.meyempire.com · wake daemon board · remotes first, PC last</p>
</main></body></html>`;
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }).end(html);
    return;
  }
  if (url.pathname === "/starting") {
    /* Dynamic placeholder (nginx @starting proxies here with the app's
     * Host): real walker stages + live elapsed timer, so "slow first boot
     * on a Pi" never looks like "broken". Probe first — if the app just
     * came up, say so (meta refresh flips to it within seconds). */
    const host = (req.headers.host || "").split(":")[0];
    const row = rows().find((r) => r.fqdn === host);
    const ws = row ? walkState.get(row.key) : null;
    let ready = false;
    if (row) ready = await httpReady(targetPort(row, currentNode(row)), 1200);
    const elapsed = ws ? Math.max(0, Math.round((Date.now() - ws.at) / 1000)) : 0;
    const step = (cls, label) => `<li class="${cls}">${label}</li>`;
    const steps = ready
      ? step("done", "Fleet contacted") + step("done", "Server is answering") + step("active", "Handing you to the app — reloading…")
      : step("done", "Fleet contacted") +
        step(ws ? "active" : "todo", ws ? `Starting the dev server on <b>${ws.node}</b> — <span id="elapsed" data-since="${ws.at}">${elapsed}s</span>` : "Starting the dev server") +
        step("todo", "First compile on the Pi (can take 1–3 min) — then straight to the app");
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="5">
<title>starting up — Mey dev fleet</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100dvh;display:grid;place-items:center;font-family:'Space Grotesk',system-ui,-apple-system,"Segoe UI",sans-serif;background:#faf8f6;color:#1c1913}
@media (prefers-color-scheme:dark){body{background:#171410;color:#f2ead9}}
main{max-width:26rem;padding:2rem 1.25rem;text-align:left}
.ring{width:40px;height:40px;margin-bottom:1.1rem;border-radius:50%;border:4px solid rgba(128,110,60,.25);border-top-color:#44ffff;animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
h1{font-size:1.3rem;margin:0 0 .9rem;font-weight:650}
ol{margin:0;padding-left:1.2rem;line-height:1.9;opacity:.92}
li.done{opacity:.75} li.active{font-weight:600} li.todo{opacity:.45}
p.note{opacity:.7;line-height:1.5;margin-top:1rem}
.foot{margin-top:1.4rem;font-size:.8rem;opacity:.5}
</style></head><body><main>
<svg width="52" height="52" viewBox="0 0 48 48" fill="none" aria-hidden="true" style="margin-bottom:.8rem"><path d="M4 24 Q24 5 44 24 Q24 43 4 24 Z" stroke="#44ffff" stroke-width="2.5"/><circle cx="24" cy="24" r="7" fill="#44ffff"/></svg>
<div class="ring" aria-hidden="true"></div>
<h1>waking up…</h1>
<ol>${steps}</ol>
<p class="note">This page is live — it refreshes itself every 5 seconds and hands you to the app the moment it answers. If the timer passes ~3 minutes, the fleet is having trouble and will keep retrying on every refresh.</p>
<p class="foot">Mey dev fleet · ${host}</p>
<script>
(function(){var el=document.getElementById("elapsed");if(!el)return;var since=+el.dataset.since;
setInterval(function(){el.textContent=Math.round((Date.now()-since)/1000)+"s";},500);})();
</script>
</main></body></html>`;
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }).end(html);
    return;
  }
  if (url.pathname === "/state") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ home: Object.fromEntries(home), lastSeen: Object.fromEntries(lastSeen), starting: [...starting.keys()], apps: rows().map((r) => ({ key: r.key, fqdn: r.fqdn, node: r.node })) }));
    return;
  }
  const tm = url.pathname.match(/^\/touch\/([\w-]+)$/);
  if (tm) {
    /* Activity heartbeat (PC watcher — scripts/fleet-activity.mjs): agent
     * edits landing via mutagen count as app use, so the app being worked
     * on is never the LRU victim. Browser requests touch the same clock. */
    const row = rows().find((r) => r.key === tm[1]);
    if (row) lastSeen.set(row.key, Date.now());
    res.writeHead(200, { "content-type": "text/plain" }).end("touched\n");
    return;
  }
  const cm = url.pathname.match(/^\/command\/([\w-]+)\/(start|stop|warm)$/);
  if (cm) {
    /* Fleet-dashboard commands (MeyMatrix-web sky seat via /api/fleet ->
     * nginx /fleet-command/ which injects the token). Disabled (401)
     * until FLEET_TOKEN is set in the unit env on the vps. */
    const token = process.env.FLEET_TOKEN || "";
    if (!token || req.headers["x-fleet-token"] !== token) { res.writeHead(401).end("bad token\n"); return; }
    const crow = rows().find((r) => r.key === cm[1]);
    if (!crow) { res.writeHead(404).end("unknown app\n"); return; }
    if (cm[2] === "stop") {
      await stopOnNode(crow, currentNode(crow));
      upUntil.delete(cm[1]);
      res.writeHead(200, { "content-type": "text/plain" }).end("stopped\n");
      return;
    }
    if (!starting.has(cm[1])) {
      starting.set(cm[1], walk(cm[1]).catch(() => false).finally(() => { starting.delete(cm[1]); walkState.delete(cm[1]); }));
    }
    res.writeHead(200, { "content-type": "text/plain" }).end(cm[2] === "warm" ? "warming\n" : "starting\n");
    return;
  }
  const m = url.pathname.match(/^\/wake\/([\w-]+)$/);
  if (!m) { res.writeHead(404).end("unknown\n"); return; }
  const slug = m[1];
  const row = rows().find((r) => r.key === slug);
  if (!row) { res.writeHead(200, { "x-fleet-state": "unknown" }).end("unknown\n"); return; }
  let up = false;
  if (Date.now() < (upUntil.get(slug) || 0)) up = true;
  else if (await httpReady(targetPort(row, currentNode(row)), 1200)) { upUntil.set(slug, Date.now() + 2000); up = true; }
  if (up) {
    lastSeen.set(slug, Date.now());
    res.writeHead(200, { "content-type": "text/plain", "x-fleet-state": "up" }).end("up\n");
    return;
  }
  if (!starting.has(slug)) {
    starting.set(slug, walk(slug).catch(() => false).finally(() => { starting.delete(slug); walkState.delete(slug); }));
  }
  res.writeHead(200, { "content-type": "text/plain", "x-fleet-state": "starting" }).end("starting\n");
});
server.listen(PORT, "127.0.0.1", () => console.log(`[fleet-wake] listening on 127.0.0.1:${PORT} (priority ${NODE_ORDER.join(" > ")})`));
