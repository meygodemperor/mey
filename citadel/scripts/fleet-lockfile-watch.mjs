#!/usr/bin/env node
/**
 * fleet-lockfile-watch — node-side dependency keeper.
 *
 * The citadel PC ships lockfile+manifest changes via mutagen continuously;
 * this watcher notices pnpm-lock.yaml changes and runs `pnpm install` so
 * the node's dev servers never run against stale dependencies. Started by
 * meyfleet-lockfile.service; does an initial install on boot (fresh node).
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lockPath = join(root, "pnpm-lock.yaml");
const POLL_MS = 4000;

function hash() {
  if (!existsSync(lockPath)) return null;
  return createHash("sha256").update(readFileSync(lockPath)).digest("hex").slice(0, 12);
}

function install(reason) {
  console.log(`[fleet-lockfile] ${reason} — running pnpm install`);
  return new Promise((resolve) => {
    const child = spawn("pnpm", ["install"], { cwd: root, stdio: "inherit", env: process.env });
    child.on("exit", (code) => { console.log(`[fleet-lockfile] install exit ${code}`); resolve(code); });
  });
}

let last = hash();
await install("initial install on start");
let pending = null;
for (;;) {
  await new Promise((r) => setTimeout(r, POLL_MS));
  const now = hash();
  if (now !== last) {
    if (pending !== now) { pending = now; await new Promise((r) => setTimeout(r, 3000)); continue; }
    last = now; pending = null;
    await install(`lockfile changed (${now})`);
  }
}
