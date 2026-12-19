#!/usr/bin/env node
/**
 * fleet-heartbeat — per-node reporter (systemd user timer, 1/min) on
 * naspi / chesspi / vps. Two jobs:
 *  1. Mutagen canary: this PC stamps citadel/.fleet-canary every minute;
 *     if the copy on this node is stale, sync has silently died (the
 *     Dec 18 incident) — push an ntfy alert.
 *  2. Threshold alerts: low free memory, hot disk, high load — push only
 *     when breached (the fleet board + wake daemon carry the history).
 * Silence is itself the dead-man's switch: every node heartbeats to the
 * same ntfy topic the owner subscribed to.
 */
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOPIC = process.env.FLEET_NTFY_TOPIC || "https://dev.meyempire.com/ntfy/mey-fleet";
const HOST = process.env.HOSTNAME || "unknown";

async function notify(msg) {
  try {
    await fetch(TOPIC, { method: "POST", body: msg, signal: AbortSignal.timeout(8000) });
  } catch { /* ntfy down: still log */ }
  console.log(`[fleet-heartbeat] ALERT ${msg}`);
}

function checkCanary() {
  try {
    const ts = Number(readFileSync(join(root, ".fleet-canary"), "utf8").trim());
    const age = Math.round((Date.now() - ts) / 1000);
    console.log(`[fleet-heartbeat] canary age ${age}s`);
    if (age > 180) void notify(`mutagen sync STALE on ${HOST}: canary ${age}s old`);
  } catch {
    console.log("[fleet-heartbeat] no canary file yet");
  }
}

function probe(cmd) {
  return new Promise((resolve) =>
    execFile("bash", ["-lc", cmd], { timeout: 10000 }, (err, stdout) =>
      resolve(err ? "" : (stdout || "").trim()),
    ),
  );
}

async function main() {
  checkCanary();
  const [memLine, diskPct, load1, units] = await Promise.all([
    probe("free -m | sed -n 2p"),
    probe("df / | sed -n 2p | awk '{gsub(/%/,\"\",$5); print $5}'"),
    probe("cut -d' ' -f1 /proc/loadavg"),
    probe("systemctl --user list-units 'meydev@*' --state=active --no-legend --plain --no-pager 2>/dev/null | grep -c meydev || true"),
  ]);
  const parts = memLine.split(/\s+/).map(Number);
  const total = parts[1] || 0;
  const avail = parts[6] || 0;
  const alerts = [];
  if (total && avail < 400) alerts.push(`memory LOW: ${avail}MB free on ${HOST}`);
  if (Number(diskPct) > 85) alerts.push(`disk ${diskPct}% on ${HOST}`);
  if (Number(load1) > 5) alerts.push(`load ${load1} on ${HOST}`);
  for (const a of alerts) await notify(a);
  console.log(`[fleet-heartbeat] ${HOST} mem ${avail}/${total}MB disk ${diskPct}% load ${load1} units ${units}`);
}

main();
