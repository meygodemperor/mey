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
import { readFileSync } from "node:fs";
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

console.log(`[fleet-run] ${slug} -> ${pkg.name} on :${row.port} (node ${row.node})`);
const child = spawn("pnpm", ["--filter", pkg.name, "exec", "next", "dev", "--port", String(row.port), "--hostname", "0.0.0.0"], {
  cwd: root, stdio: "inherit", env: process.env,
});
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => child.kill(sig));
child.on("exit", (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
