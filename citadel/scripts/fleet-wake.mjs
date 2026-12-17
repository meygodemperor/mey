#!/usr/bin/env node
/**
 * fleet-wake — on-demand starter for the Mey dev fleet (runs ON the vps).
 *
 * nginx auth_request target: before proxying https://dev.<app>.… the VPS
 * nginx subrequests GET /wake/<slug> here. Warm -> 200 "up" immediately.
 * Cold -> 200 "starting" immediately (nginx's 502 handling then serves the
 * self-refreshing "waking up…" page), while a background walker starts the
 * app on its assigned node; if that node cannot bring it up, the walker
 * walks the placement priority (naspi > chesspi > vps > citadel-PC) and
 * re-points the app's per-app nginx conf at whichever node came up.
 * Remote-first is policy: the PC (agent + browser tabs) is overflow-last.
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
import { createServer as createHttpServer } from "node:http";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.FLEET_WAKE_PORT || 8311);
const IDLE_STOP_MS = Number(process.env.FLEET_IDLE_STOP_HOURS || 0) * 3600_000;
const NODE_ORDER = ["naspi", "chesspi", "vps", "citadel"];
/* node -> admin ssh via its reverse tunnel (see fleet-node.mjs ADMIN_PORT) */
const NODE_SSH = {
  naspi:   { port: 2221, user: "will" },
  chesspi: { port: 2222, user: "pi" },
  citadel: { port: 2220, user: "annekin" },
};
const STATE_FILE = join(homedir(), ".config/meyfleet/wake-state.json");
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
function execFileP(file, args) {
  return new Promise((resolve) => execFile(file, args, { timeout: 60000 }, (err) => resolve(!err)));
}
async function startOnNode(row, node) {
  const unit = `meydev@${row.key}.service`;
  if (node === "vps") return execFileP("systemctl", ["--user", "start", unit]);
  const ssh = NODE_SSH[node];
  if (!ssh) return false;
  return execFileP("ssh", ["-p", String(ssh.port), "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
    `${ssh.user}@127.0.0.1`, "systemctl", "--user", "start", unit]);
}
async function stopOnNode(row, node) {
  const unit = `meydev@${row.key}.service`;
  if (node === "vps") return execFileP("systemctl", ["--user", "stop", unit]);
  const ssh = NODE_SSH[node];
  if (!ssh) return false;
  return execFileP("ssh", ["-p", String(ssh.port), "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
    `${ssh.user}@127.0.0.1`, "systemctl", "--user", "stop", unit]);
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
function currentNode(row) { return home.get(row.key) || row.node; }

const lastSeen = new Map();
const upUntil = new Map();
const starting = new Map();
for (const r of rows()) lastSeen.set(r.key, Date.now());
/* re-apply persisted overflow homes after a daemon restart */
(async () => {
  for (const [slug, node] of home) {
    const row = rows().find((r) => r.key === slug);
    if (row) await applyConf(row, node);
  }
})();

async function walk(slug) {
  const row = rows().find((r) => r.key === slug);
  if (!row) return false;
  const candidates = [row.node, ...NODE_ORDER.filter((n) => n !== row.node)];
  for (const node of candidates) {
    const port = targetPort(row, node);
    if (await listeningOn(port)) { await setHome(row, node); lastSeen.set(slug, Date.now()); return true; }
    console.log(`[fleet-wake] cold start ${slug} on ${node}`);
    await startOnNode(row, node);
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (await listeningOn(port, 1200)) {
        await setHome(row, node);
        lastSeen.set(slug, Date.now());
        console.log(`[fleet-wake] ${slug} up on ${node}`);
        return true;
      }
      await sleep(1500);
    }
    console.log(`[fleet-wake] ${slug} did not come up on ${node} — trying next in priority`);
  }
  return false;
}

if (IDLE_STOP_MS > 0) {
  setInterval(async () => {
    for (const row of rows()) {
      const node = currentNode(row);
      const seen = lastSeen.get(row.key) || 0;
      if (Date.now() - seen > IDLE_STOP_MS && await listeningOn(targetPort(row, node))) {
        console.log(`[fleet-wake] idle-stop ${row.key} on ${node} (unvisited ${Math.round((Date.now() - seen) / 60000)}m)`);
        await stopOnNode(row, node);
      }
    }
  }, 60000).unref?.();
}

const server = createHttpServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/health") { res.writeHead(200).end("ok\n"); return; }
  if (url.pathname === "/state") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ home: Object.fromEntries(home), lastSeen: Object.fromEntries(lastSeen), starting: [...starting.keys()] }));
    return;
  }
  const m = url.pathname.match(/^\/wake\/([\w-]+)$/);
  if (!m) { res.writeHead(404).end("unknown\n"); return; }
  const slug = m[1];
  const row = rows().find((r) => r.key === slug);
  if (!row) { res.writeHead(200, { "x-fleet-state": "unknown" }).end("unknown\n"); return; }
  let up = false;
  if (Date.now() < (upUntil.get(slug) || 0)) up = true;
  else if (await listeningOn(targetPort(row, currentNode(row)))) { upUntil.set(slug, Date.now() + 2000); up = true; }
  if (up) {
    lastSeen.set(slug, Date.now());
    res.writeHead(200, { "content-type": "text/plain", "x-fleet-state": "up" }).end("up\n");
    return;
  }
  if (!starting.has(slug)) {
    starting.set(slug, walk(slug).catch(() => false).finally(() => starting.delete(slug)));
  }
  res.writeHead(200, { "content-type": "text/plain", "x-fleet-state": "starting" }).end("starting\n");
});
server.listen(PORT, "127.0.0.1", () => console.log(`[fleet-wake] listening on 127.0.0.1:${PORT} (priority ${NODE_ORDER.join(" > ")})`));
