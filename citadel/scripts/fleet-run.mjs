#!/usr/bin/env node
/**
 * fleet-run — node-side launcher for one fleet app (invoked by meydev@<slug>).
 *
 * Reads scripts/fleet.tsv (synced in by mutagen, so the registry is always
 * current on the node), resolves the app's package name, and runs its Next
 * dev server bound to 0.0.0.0 on the registered port. The VPS nginx reaches
 * it over the node's SSH reverse tunnel; HMR works because the dev server
 * watches the node's LOCAL disk (mutagen lands edits there in <1s on LAN).
 *
 * Usage: node scripts/fleet-run.mjs <slug>     (slug = projects.tsv key)
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const slug = process.argv[2];
if (!slug) { console.error("usage: fleet-run.mjs <slug>"); process.exit(2); }

function fleetRows() {
  return readFileSync(join(root, "scripts/fleet.tsv"), "utf8")
    .split("\n").filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [key, dir, node, port, tunnel] = l.split("\t"); return { key, dir, node, port: Number(port), tunnel: Number(tunnel) }; });
}

const row = fleetRows().find((r) => r.key === slug);
if (!row) { console.error(`fleet-run: no fleet.tsv row for "${slug}"`); process.exit(1); }

const pkg = JSON.parse(readFileSync(join(root, row.dir, "package.json"), "utf8"));
if (!pkg.name) { console.error(`fleet-run: ${row.dir}/package.json has no name`); process.exit(1); }

/* Kit-change .next purge: Turbopack's persistent dev cache keeps per-route
 * compiles from before a kit change; unvisited routes would serve stale
 * chunks against fresh SSR (hydration skew, Dec 19). Hash the kit sources
 * (path+size+mtime); when it differs from this node's per-app marker,
 * purge the app's .next before starting. Marker lives in node-local state
 * (~/.config/meyfleet) so mutagen never syncs it back to the PC. */
function kitHash() {
  const paths = [];
  for (const k of ["ui", "pwa", "auth", "supabase", "font", "editor"]) {
    const base = join(root, "meymatrix", k, "src");
    if (!existsSync(base)) continue;
    const stack = [base];
    while (stack.length) {
      const dir = stack.pop();
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) stack.push(p);
        else if (e.isFile()) paths.push(p);
      }
    }
  }
  paths.sort();
  const h = createHash("sha256");
  for (const p of paths) { const st = statSync(p); h.update(`${p}:${st.size}:${st.mtimeMs}\n`); }
  return { hash: h.digest("hex").slice(0, 16), files: paths.length };
}
{
  const { hash: kh, files: kf } = kitHash();
  const stateDir = join(homedir(), ".config/meyfleet");
  mkdirSync(stateDir, { recursive: true });
  const marker = join(stateDir, `kit-hash-${slug}`);
  const prev = existsSync(marker) ? readFileSync(marker, "utf8").trim() : "";
  const nextDir = join(root, row.dir, ".next");
  if (prev !== kh) {
    if (existsSync(nextDir)) {
      console.log(`[fleet-run] kit sources changed (${prev || "none"} -> ${kh}, ${kf} files) — purging ${row.dir}/.next`);
      rmSync(nextDir, { recursive: true, force: true });
    }
    writeFileSync(marker, kh);
  } else {
    console.log(`[fleet-run] kit hash current (${kh}) — keeping .next cache`);
  }
}

console.log(`[fleet-run] ${slug} -> ${pkg.name} on :${row.port} (node ${row.node})`);
const child = spawn("pnpm", ["--filter", pkg.name, "exec", "next", "dev", "--port", String(row.port), "--hostname", "0.0.0.0"], {
  cwd: root, stdio: "inherit", env: process.env,
});
/* Deliberate stop (systemd/wake SIGTERM): forward to the child, then exit
 * clean so the unit ends `success`, not `failed` — otherwise every
 * intentional stop/eviction fires OnFailure=notify-ntfy and buries real
 * crash alerts (2026-12-21: wake stop at 07:26 alerted as a "crash").
 * Genuine child failures (no signal received by us) still propagate
 * nonzero. Compile errors never reach here: `next dev` stays up serving
 * 500s until the edit is fixed — by design, never an exit loop. */
let stopping = false;
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { stopping = true; child.kill(sig); });
child.on("exit", (code, signal) => process.exit(stopping ? 0 : (signal ? 1 : (code ?? 1))));
