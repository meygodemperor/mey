#!/usr/bin/env node
/**
 * fleet — control plane for the Mey dev fleet (the "dev." tier).
 *
 *   node scripts/fleet.mjs status                 # app x node x state table
 *   node scripts/fleet.mjs doctor                 # node health snapshot
 *   node scripts/fleet.mjs start <slug> [slug…]   # start dev server(s) on their node
 *   node scripts/fleet.mjs stop <slug> [slug…]
 *   node scripts/fleet.mjs restart <slug> [slug…]
 *   node scripts/fleet.mjs move <slug> <node>     # re-home an app (registry+s+nginx)
 *   node scripts/fleet.mjs sync                   # ensure mutagen PC->node sessions
 *   node scripts/fleet.mjs bootstrap <node>       # Node24/pnpm/mutagen/units on a node
 *   node scripts/fleet.mjs render                 # regenerate VPS nginx fleet blocks
 *   node scripts/fleet.mjs dns [slug]             # fleet-dns.sh for one/all apps
 *
 * Topology: agent edits /mey/citadel here; mutagen mirrors to each node
 * (sub-second on LAN); the node's `next dev` hot-reloads from local disk;
 * the VPS nginx terminates https://dev.<app>.meyempire.com and proxies over
 * the node's SSH reverse tunnel (127.0.0.1:<tunnel> on the VPS). Registry:
 * scripts/fleet.tsv (slug, appdir, node, port, tunnel, fqdn). Slugs accept
 * the short forms too (`avatar` -> meyavatar), mirroring dev.mjs.
 *
 * PLACEMENT PRIORITY (remote-first, codified): naspi > chesspi > vps >
 * citadel (this PC, LAST — it runs the agent + browser tabs). fleet.tsv
 * assigns apps to remotes; `move <slug> citadel` is the deliberate overflow.
 * The wake daemon walks the same order when a cold app won't start on its
 * assigned node, re-pointing that app's nginx upstream (per-app conf.d
 * file) at whichever node came up. Tunnel ports are per-(app,node) slots
 * derived in slotPort() below — every node forwards every app's slot for
 * itself, so any node can serve any app without port conflicts.
 *
 * FLEET POOL (Dec 19 policy): there are no designated apps per node — the
 * fleet is one compute pool (15 resident slots across naspi/chesspi/vps/
 * citadel). Placement happens at start/wake time among healthy nodes with
 * free capacity (registry node is a home preference only, honored when
 * healthy with room). A full node SPILLS to the next healthy node —
 * eviction only if the whole fleet is full, always longest-untouched
 * (meyavatar pinned). Down nodes are never targets (30s health probes);
 * a dynamic start updates the registry's home node to wherever it landed.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const NODES = {
  naspi:   { ssh: "naspi",   home: "/home/will" },
  chesspi: { ssh: "chesspi", home: "/home/pi" },
  vps:     { ssh: "vps",     home: "/home/will" },
  citadel: { ssh: null,      home: "/home/annekin", local: true },
};
/* Placement priority (owner-directed Dec 19): VPS first (wired, public,
 * zero tunnel latency), Pis for overflow, PC last. */
const NODE_ORDER = ["vps", "naspi", "chesspi", "citadel"];
const MUTAGEN_VERSION = "v0.18.1";
const MUTAGEN_IGNORES = ["**/node_modules", "**/.next", "**/.vercel", "**/.turbo", "**/.pnpm-store", "**/dist", "**/next-env.d.ts", "**/*.tsbuildinfo", ".git", ".dev-servers", ".deploy", "recovery"];

function rows() {
  return readFileSync(join(here, "fleet.tsv"), "utf8")
    .split("\n").filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [key, dir, node, port, tunnel, fqdn] = l.split("\t"); return { key, dir, node, port, tunnel, fqdn }; });
}
function resolveSlug(name) {
  const all = rows();
  return all.find((r) => r.key === name || r.key === `mey${name}`)?.key ?? name;
}
function rowFor(name) { return rows().find((r) => r.key === resolveSlug(name)); }

/* Per-(app,node) tunnel slot on the VPS: 13100 + appIdx*4 + nodeIdx. */
function slotPort(slug, node) {
  const idx = rows().findIndex((r) => r.key === slug);
  return 13100 + idx * 4 + NODE_ORDER.indexOf(node);
}
function targetPortFor(row) { return row.node === "vps" ? Number(row.port) : slotPort(row.key, row.node); }

function ssh(node, remoteCmd, opts = {}) {
  if (NODES[node]?.local) return spawnSync("bash", ["-lc", remoteCmd], { encoding: "utf8", ...opts });
  const target = NODES[node]?.ssh ?? node;
  const r = spawnSync("ssh", ["-o", "ConnectTimeout=10", target, remoteCmd], { encoding: "utf8", ...opts });
  return r;
}
function sshOk(node, remoteCmd) {
  const r = ssh(node, remoteCmd);
  if (r.status !== 0) console.error(`  ssh ${node} failed (${r.status}): ${(r.stderr || "").trim().split("\n").slice(-2).join("; ")}`);
  return r.status === 0;
}
function citadelDir(node) { return `${NODES[node].home}/mey/citadel`; }

/* Node liveness for dynamic placement: down nodes are never targets. */
function nodeUp(node) {
  if (node === "citadel") return true;
  const r = spawnSync("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=6", NODES[node].ssh, "true"], { timeout: 10000 });
  return r.status === 0;
}
/* Physical RAM rails per node — keep in sync with fleet-wake.mjs HARD_CAP.
 * VPS raised to 4 with zram (Dec 19): 4×450MB + mail/MeyAI ≈ 2.3GB, zram
 * absorbs spikes, MemoryMax bounds each unit. */
const HARD_CAP = { vps: 4, naspi: 5, chesspi: 5, citadel: 2 };
function countRunning(node) {
  const r = ssh(node, `systemctl --user list-units 'meydev@*' --no-legend --plain --state=active --no-pager 2>/dev/null | grep -c meydev@ || true`);
  const n = parseInt((r.stdout || "0").trim(), 10);
  return Number.isFinite(n) ? n : 99;
}

/* ---------------- status / doctor ---------------- */

function nodeStates(node) {
  const r = ssh(node, `systemctl --user list-units 'meydev@*' --no-legend --plain --no-pager 2>/dev/null | awk '{print $1, $3}'`);
  const active = new Set();
  for (const line of (r.stdout || "").split("\n")) {
    const m = line.match(/meydev@([\w-]+)\.service\s+(\S+)/);
    if (m && m[2] === "active") active.add(m[1]);
  }
  return active;
}

function cmdStatus() {
  const health = Object.fromEntries(NODE_ORDER.map((n) => [n, nodeUp(n)]));
  console.log(`nodes: ${NODE_ORDER.map((n) => `${n} ${health[n] ? "▲up" : "▼down"}`).join(" · ")}`);
  /* Actual serving homes from the wake daemon (dynamic placement may have
   * moved apps off their registry node; "*" marks a moved app). */
  let homes = {};
  try {
    const r = spawnSync("ssh", ["-o", "BatchMode=yes", "-o", "ConnectTimeout=8", "vps", "curl -s -m 5 http://127.0.0.1:8311/state"], { encoding: "utf8", timeout: 15000 });
    homes = JSON.parse(r.stdout || "{}").home || {};
  } catch { /* daemon unreachable — fall back to registry homes */ }
  const states = {};
  for (const node of Object.keys(NODES)) states[node] = nodeStates(node);
  for (const r of rows()) {
    const effective = homes[r.key] || r.node;
    const on = states[effective]?.has(r.key);
    console.log(`${on ? "●" : "○"} ${r.key.padEnd(12)} ${effective.padEnd(8)}${effective !== r.node ? "*" : " "} :${r.port.padEnd(6)} https://${r.fqdn}`);
  }
  const running = rows().filter((r) => states[homes[r.key] || r.node]?.has(r.key)).length;
  console.log(`\n${running}/${rows().length} fleet apps running.`);
}

function cmdDoctor() {
  for (const node of Object.keys(NODES)) {
    const r = ssh(node, `printf 'model: '; cat /proc/device-tree/model 2>/dev/null | tr -d '\\0'; echo; free -h | sed -n 2p; df -h / | sed -n 2p; printf 'node: '; node -v 2>/dev/null || echo none; printf 'pnpm: '; pnpm --version 2>/dev/null || echo none; uptime`);
    console.log(`== ${node}\n${(r.stdout || "(unreachable)").trim()}\n`);
  }
  const m = spawnSync("mutagen", ["sync", "list"], { encoding: "utf8" });
  console.log("== mutagen sessions (this PC)\n" + ((m.stdout || "").trim().split("\n").filter((l) => /Name:|Status:/.test(l)).join("\n") || m.stdout || "(none)"));
}

/* ---------------- start / stop / move ---------------- */

function cmdStartStop(verb, names) {
  let reassigned = false;
  for (const name of names) {
    const r = rowFor(name);
    if (!r) { console.error(`unknown app "${name}" — known: ${rows().map((x) => x.key).join(", ")}`); process.exitCode = 1; continue; }
    /* Owner law (Dec 21): citadel (owner PC) is never a dev placement. */
    if ((verb === "start" || verb === "restart") && r.node === "citadel") {
      console.error(`refusing to ${verb} ${r.key} on citadel (owner PC): fleet-only placement — move it first: node scripts/fleet.mjs move ${r.key} <node>`);
      process.exitCode = 1;
      continue;
    }
    if (verb === "start") {
      /* Fleet-pool placement: home node if healthy with room, else the next
       * healthy node with a free slot (priority order). Never target a down
       * or full node while the pool has room elsewhere. */
      const pref = [r.node, ...NODE_ORDER.filter((n) => n !== r.node && n !== "citadel")].filter((n) => n !== "citadel");
      let pick = null;
      for (const n of pref) { if (nodeUp(n) && countRunning(n) < HARD_CAP[n]) { pick = n; break; } }
      if (!pick) {
        console.log(`! ${r.key}: no healthy node with free capacity — starting on ${r.node} anyway (wake pool will sort it out)`);
      } else if (pick !== r.node) {
        console.log(`! ${r.key}: home ${r.node} unavailable/full — pool placement on ${pick} (registry updated)`);
        const lines = readFileSync(join(here, "fleet.tsv"), "utf8").split("\n").map((l) => {
          const [key, dir, n, port, tunnel, fqdn] = l.split("\t");
          return key === r.key ? [key, dir, pick, port, tunnel, fqdn].join("\t") : l;
        });
        writeFileSync(join(here, "fleet.tsv"), lines.join("\n"));
        r.node = pick;
        reassigned = true;
      }
    }
    if (verb === "stop" && !nodeUp(r.node)) {
      console.log(`- ${r.key} on ${r.node}: node down, already off`);
      continue;
    }
    if (r.node !== "vps") sshOk(r.node, "systemctl --user start meyfleet-tunnel.service 2>/dev/null; true");
    let cmd = `systemctl --user ${verb} meydev@${r.key}.service`;
    if (verb === "start") cmd += `; (sleep 2; curl -s -m 180 http://127.0.0.1:${r.port}/ >/dev/null 2>&1) &`;
    const ok = sshOk(r.node, cmd);
    console.log(`${ok ? "✓" : "✖"} ${verb} ${r.key} on ${r.node} — https://${r.fqdn}`);
  }
  if (reassigned) cmdRender();
}

function cmdMove(slugRaw, node) {
  const r = rowFor(slugRaw);
  if (!r) { console.error(`unknown app "${slugRaw}"`); process.exit(1); }
  if (!NODES[node]) { console.error(`unknown node "${node}" — known: ${Object.keys(NODES).join(", ")}`); process.exit(1); }
  if (node === "citadel") { console.error(`refusing to move ${r.key} to citadel (owner PC): fleet-only placement (owner law Dec 21)`); process.exit(1); }
  const old = r.node;
  if (old === node) { console.log(`${r.key} already on ${node}`); return; }
  const lines = readFileSync(join(here, "fleet.tsv"), "utf8").split("\n").map((l) => {
    const [key, dir, n, port, tunnel, fqdn] = l.split("\t");
    return key === r.key ? [key, dir, node, port, tunnel, fqdn].join("\t") : l;
  });
  writeFileSync(join(here, "fleet.tsv"), lines.join("\n"));
  console.log(`moved ${r.key}: ${old} -> ${node} (fleet.tsv updated; mutagen will sync it, nudging now)`);
  for (const n of [old, node]) {
    if (n !== "citadel") spawnSync("scp", ["-o", "ConnectTimeout=10", join(here, "fleet.tsv"), `${NODES[n].ssh}:${citadelDir(n)}/scripts/fleet.tsv`], { stdio: "inherit" });
    sshOk(n, `set -a; . ~/.config/meyfleet/node.env 2>/dev/null; set +a; node ${citadelDir(n)}/scripts/fleet-node.mjs write-tunnel >/dev/null 2>&1; systemctl --user restart meyfleet-tunnel.service 2>/dev/null; true`);
  }
  sshOk(old, `systemctl --user stop meydev@${r.key}.service 2>/dev/null; true`);
  sshOk(node, `systemctl --user start meydev@${r.key}.service`);
  cmdRender();
  console.log(`✓ ${r.key} now served from ${node} — https://${r.fqdn} (same name, new home)`);
}

/* ---------------- mutagen sync + bootstrap ---------------- */

function mutagenSessions() {
  const r = spawnSync("mutagen", ["sync", "list"], { encoding: "utf8" });
  return (r.stdout || "").split("\n").filter((l) => l.startsWith("Name:")).map((l) => l.slice(5).trim());
}

function ensureSession(node) {
  if (node === "citadel") return; // the PC is the sync alpha itself — native tree
  const name = `citadel-${node}`;
  if (mutagenSessions().includes(name)) { console.log(`mutagen ${name}: exists`); return; }
  const beta = `${NODES[node].ssh}:${citadelDir(node)}`;
  const args = ["sync", "create", "--name", name, "--mode", "one-way-safe", "--watch-polling-interval", "1",
    ...MUTAGEN_IGNORES.flatMap((i) => ["--ignore", i]), root, beta];
  const r = spawnSync("mutagen", args, { encoding: "utf8", timeout: 120000 });
  console.log(`mutagen ${name}: ${r.status === 0 ? "created" : "FAILED"}\n${(r.stdout || "")}${(r.stderr || "")}`);
  if (r.status !== 0) process.exit(1);
}

function cmdSync() { for (const node of Object.keys(NODES)) ensureSession(node); }

function cmdBootstrap(node) {
  if (!NODES[node]) { console.error(`known nodes: ${Object.keys(NODES).join(", ")}`); process.exit(1); }
  if (node === "citadel") { console.error("citadel (this PC) needs no bootstrap: run `bash scripts/fleet-node-units.sh` locally with FLEET_NODE=citadel in ~/.config/meyfleet/node.env"); process.exit(1); }
  console.log(`== bootstrap ${node}: node prep (Node 24, pnpm, mutagen, linger)…`);
  const install = readFileSync(join(here, "fleet-node-install.sh"));
  const r = spawnSync("ssh", ["-o", "ConnectTimeout=10", NODES[node].ssh, `bash -s ${node}`], { input: install, stdio: ["pipe", "inherit", "inherit"], timeout: 900000 });
  if (r.status !== 0) { console.error("node install failed"); process.exit(1); }
  ensureSession(node);
  console.log(`== bootstrap ${node}: waiting for first sync…`);
  const probe = `test -f ${citadelDir(node)}/scripts/fleet-node.mjs`;
  const deadline = Date.now() + 600000;
  let synced = false;
  while (Date.now() < deadline) {
    if (ssh(node, probe).status === 0) { synced = true; break; }
    spawnSync("sleep", ["3"]);
  }
  if (!synced) { console.error("sync did not land scripts/fleet-node.mjs in 600s — check `mutagen sync list`"); process.exit(1); }
  const u = ssh(node, `bash ${citadelDir(node)}/scripts/fleet-node-units.sh`, { stdio: "inherit", timeout: 120000 });
  if (u.status !== 0) { console.error("unit install failed"); process.exit(1); }
  console.log(`✓ ${node} bootstrapped. Initial pnpm install runs in background — watch: ssh ${node} 'journalctl --user -u meyfleet-lockfile -f'`);
}

/* ---------------- nginx render + dns ---------------- */

function fleetFiles() {
  const all = rows();
  const cert = "/etc/letsencrypt/live/meyempire-dev/fullchain.pem";
  const key = "/etc/letsencrypt/live/meyempire-dev/privkey.pem";
  const hdr = "# Mey dev fleet — GENERATED by scripts/fleet.mjs render. Do not edit by hand.\n";
  /* Shared secret for the /fleet-command bridge (MeyMatrix-web sky seat):
   * baked into the VPS nginx conf at render time; the wake daemon checks
   * it on every /command request. Empty = commands disabled (401). */
  const fleetToken = (() => {
    try { return readFileSync(join(process.env.HOME || "", ".config", "meyfleet", "fleet-token"), "utf8").trim(); }
    catch { return process.env.FLEET_TOKEN || ""; }
  })();
  const files = [{
    name: "fleet-redirect.conf",
    content: `${hdr}map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}
server {
    listen 80;
    listen [::]:80;
    server_name ${all.map((r) => r.fqdn).join(" ")} dev.meyempire.com;
    return 301 https://$host$request_uri;
}
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name dev.meyempire.com;
    ssl_certificate ${cert};
    ssl_certificate_key ${key};
    location / {
        proxy_pass http://127.0.0.1:8311/status;
        proxy_set_header Host $host;
        access_log off;
    }
    # Fleet dashboard bridges (MeyMatrix-web sky seat at /fleet): state is
    # read-only fleet placement (same sensitivity as the board); commands
    # are token-gated — nginx injects X-Fleet-Token from the render-time
    # secret, the wake daemon verifies it per request.
    location = /fleet-state {
        proxy_pass http://127.0.0.1:8311/state;
        access_log off;
    }
    location /fleet-command/ {
        proxy_pass http://127.0.0.1:8311/command/;
        proxy_set_header X-Fleet-Token ${fleetToken};
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
        access_log off;
    }
    # ntfy push alerts (scripts/fleet-heartbeat.mjs, notify-ntfy@ units).
    # Owner subscribes: https://dev.meyempire.com/ntfy/mey-fleet
    location /ntfy/ {
        proxy_pass http://127.0.0.1:2586/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_buffering off;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
        access_log off;
    }
}
`,
  }];
  for (const r of all) {
    const targetPort = targetPortFor(r);
    files.push({ name: `fleet-${r.key}.conf`, content: `${hdr}upstream fleet_${r.key} {
    server 127.0.0.1:${targetPort};
    keepalive 32;
}
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name ${r.fqdn};
    ssl_certificate ${cert};
    ssl_certificate_key ${key};
    client_max_body_size 50m;
    # Supabase auth cookies are chunked and huge — default 4k header
    # buffers 502 the OAuth callback ("upstream sent too big header").
    proxy_buffer_size 64k;
    proxy_buffers 32 64k;
    proxy_busy_buffers_size 128k;
    large_client_header_buffers 8 64k;
    # Cold-wake: if the app's dev server is down, nginx asks fleet-wake to
    # start it and waits (up to ~150s) before proxying. Warm apps: ~1ms.
    auth_request /__wake_${r.key};
    location = /__wake_${r.key} {
        internal;
        proxy_pass http://127.0.0.1:8311/wake/${r.key};
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
        proxy_set_header Host "";
        proxy_connect_timeout 5s;
        proxy_read_timeout 15s;
        error_page 502 503 504 =200 /__starting_static;
        access_log off;
    }
    location = /__fleet_starting {
        internal;
        proxy_pass http://127.0.0.1:8311/starting;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_connect_timeout 5s;
        proxy_read_timeout 15s;
        error_page 502 503 504 =200 /__starting_static;
        add_header Refresh "5; $request_uri" always;
        add_header Cache-Control "no-store" always;
        access_log off;
        error_log off;
    }
    # Last-resort static placeholder if the wake daemon itself is down —
    # a cold visit must never become a bare nginx error.
    location = /__starting_static {
        internal;
        root /var/www/mey-fleet;
        try_files /starting.html =502;
        add_header Refresh "5; $request_uri" always;
        add_header Cache-Control "no-store" always;
        access_log off;
        error_log off;
    }
    # Dev chunks are NOT content-addressed (same URI, new body after
    # recompile) — never cache them at the edge (hydration skew, Dec 19).
    # Served live from the node every time; keepalive keeps it warm.
    location /_next/static/ {
        auth_request /__wake_${r.key};
        proxy_pass http://fleet_${r.key};
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 180s;
        access_log off;
    }
    # HMR websocket: NO auth_request (its ~2.4s round-trip kills the
    # upgrade — the page load already woke the app) and a direct
    # proxy_pass (websockets must bypass the keepalive upstream pool).
    # Connection uses the $connection_upgrade map (fleet-redirect.conf).
    location /_next/hmr {
        proxy_pass http://127.0.0.1:${targetPort};
        proxy_http_version 1.1;
        # Next dev origin-checks the HMR websocket by Host: the public
        # dev.* hostname gets a bare 404 from Next itself. Present the
        # dev server its own bind address (browser Origin still passes
        # because the check is Host-based) — verified night of Dec 19.
        auth_request off;
        proxy_set_header Host 127.0.0.1:${targetPort};
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_buffering off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        access_log off;
        error_log off;
    }
    location /_next/webpack-hmr {
        proxy_pass http://127.0.0.1:${targetPort};
        proxy_http_version 1.1;
        auth_request off;
        proxy_set_header Host 127.0.0.1:${targetPort};
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_buffering off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        access_log off;
        error_log off;
    }
    location / {
        proxy_intercept_errors on;
        error_page 500 502 503 504 =200 /__fleet_starting;
        proxy_pass http://fleet_${r.key};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_buffering off;
        proxy_read_timeout 180s;
        proxy_send_timeout 180s;
        access_log /var/log/nginx/mey-fleet-access.log;
        error_log /var/log/nginx/mey-fleet-error.log;
    }
}` });
  }
  return files;
}

function cmdRender() {
  const files = fleetFiles();
  const dir = mkdtempSync(join(tmpdir(), "meyfleet-"));
  for (const f of files) writeFileSync(join(dir, f.name), f.content);
  for (const f of files) {
    const cp = spawnSync("scp", ["-o", "ConnectTimeout=10", join(dir, f.name), `vps:/tmp/${f.name}`], { encoding: "utf8" });
    if (cp.status !== 0) { console.error(`scp ${f.name} to vps failed:\n${cp.stderr}`); process.exit(1); }
  }
  const cp2 = spawnSync("scp", ["-o", "ConnectTimeout=10", join(here, "fleet/starting.html"), "vps:/tmp/mey-fleet-starting.html"], { encoding: "utf8" });
  if (cp2.status !== 0) { console.error("scp starting.html to vps failed:\n" + cp2.stderr); process.exit(1); }
  const names = files.map((f) => f.name).join(" ");
  const r = ssh("vps", `sudo install -D -m 644 /tmp/mey-fleet-starting.html /var/www/mey-fleet/starting.html && sudo mkdir -p /var/cache/nginx/fleet-static && sudo chown www-data:www-data /var/cache/nginx/fleet-static && sudo rm -f /etc/nginx/conf.d/fleet.conf && sudo find /etc/nginx/conf.d -maxdepth 1 -name 'fleet-*.conf' -delete && for f in ${names}; do sudo install -m 644 /tmp/$f /etc/nginx/conf.d/$f || exit 1; done && sudo nginx -t && sudo systemctl reload nginx && echo RENDER-OK`);
  console.log((r.stdout || "").trim().split("\n").pop() || "render failed");
  if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
}

function cmdDns(names) {
  const targets = names?.length ? names.map(rowFor).filter(Boolean) : rows();
  let failures = 0;
  for (const r of targets) {
    const res = spawnSync("bash", [join(here, "fleet-dns.sh"), r.fqdn], { stdio: "inherit" });
    if (res.status !== 0) { console.error(`✖ dns failed for ${r.fqdn} (continuing)`); failures += 1; }
  }
  if (failures) process.exit(1);
}

/* ---------------- main ---------------- */

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === "status") cmdStatus();
else if (cmd === "doctor") cmdDoctor();
else if (cmd === "start") cmdStartStop("start", rest);
else if (cmd === "stop") cmdStartStop("stop", rest);
else if (cmd === "restart") cmdStartStop("restart", rest);
else if (cmd === "move") cmdMove(rest[0], rest[1]);
else if (cmd === "sync") cmdSync();
else if (cmd === "bootstrap") cmdBootstrap(rest[0]);
else if (cmd === "render") cmdRender();
else if (cmd === "dns") cmdDns(rest.length ? rest : null);
else { console.error(`usage: fleet.mjs [status|doctor|start|stop|restart|move|sync|bootstrap|render|dns] …`); process.exit(1); }
