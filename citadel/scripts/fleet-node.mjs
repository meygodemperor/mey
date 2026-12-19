#!/usr/bin/env node
/**
 * fleet-node — node-side fleet maintenance (run ON a fleet node).
 *
 *   node scripts/fleet-node.mjs write-tunnel
 *
 * Regenerates ~/.config/systemd/user/meyfleet-tunnel.service from the
 * synced fleet.tsv: one SSH reverse-tunnel process per node carrying a
 * -R forward for every app hosted here (VPS localhost:tunnel -> node
 * localhost:port) plus an admin SSH forward (VPS localhost:222x -> :22).
 * The VPS nginx is the public front door; tunnels are node->VPS dial-out,
 * so no home port is ever exposed. No-op on the vps node itself.
 *
 * Node identity comes from $FLEET_NODE (set in ~/.config/meyfleet/node.env
 * by the installer; systemd units load it via EnvironmentFile).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cmd = process.argv[2];

function nodeName() {
  if (process.env.FLEET_NODE) return process.env.FLEET_NODE;
  const envFile = join(homedir(), ".config/meyfleet/node.env");
  if (existsSync(envFile)) {
    const m = readFileSync(envFile, "utf8").match(/FLEET_NODE=(\S+)/);
    if (m) return m[1];
  }
  return null;
}

function fleetRows() {
  return readFileSync(join(root, "scripts/fleet.tsv"), "utf8")
    .split("\n").filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [key, dir, n, port, tunnel] = l.split("\t"); return { key, dir, node: n, port, tunnel }; });
}

/* MUST match NODE_ORDER in fleet.mjs + fleet-wake.mjs (slot series
 * 13100+idx*4+nodeIdx): drift here silently binds Pis' tunnels on the
 * wrong slots while nginx/daemon probe the right ones (found Dec 19
 * night — Pi-homed apps unreachable despite healthy units). */
const NODE_ORDER = ["vps", "naspi", "chesspi", "citadel"];
function slotPort(slug, node) {
  const idx = fleetRows().findIndex((r) => r.key === slug);
  return 13100 + idx * 4 + NODE_ORDER.indexOf(node);
}

const ADMIN_PORT = { naspi: 2221, chesspi: 2222, citadel: 2220 };

function writeTunnel() {
  const node = nodeName();
  if (!node) { console.error("fleet-node: FLEET_NODE unset (see ~/.config/meyfleet/node.env)"); process.exit(1); }
  if (node === "vps") { console.log("fleet-node: vps node — no tunnel needed"); return; }
  /* Forward EVERY app's slot for THIS node (not just assigned apps): the
   * wake daemon may overflow-start any app here, and per-node slots mean
   * forwards never collide between nodes. */
  const rows = fleetRows();
  const forwards = [
    ...rows.map((r) => `-R 127.0.0.1:${slotPort(r.key, node)}:127.0.0.1:${r.port}`),
    ...(ADMIN_PORT[node] ? [`-R 127.0.0.1:${ADMIN_PORT[node]}:127.0.0.1:22`] : []),
  ];
  const unit = `[Unit]
Description=Mey fleet reverse tunnels (${node} -> VPS)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/bin/ssh -N -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes -o BatchMode=yes -o StrictHostKeyChecking=accept-new ${forwards.join(" ")} will@172.105.87.93
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
`;
  const dir = join(homedir(), ".config/systemd/user");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "meyfleet-tunnel.service"), unit);
  execFileSync("systemctl", ["--user", "daemon-reload"], { stdio: "inherit" });
  console.log(`fleet-node: tunnel unit written for ${node} (${rows.length} app-slot forward(s)${ADMIN_PORT[node] ? " + admin ssh" : ""})`);
}

if (cmd === "write-tunnel") writeTunnel();
else { console.error("usage: fleet-node.mjs write-tunnel"); process.exit(2); }
