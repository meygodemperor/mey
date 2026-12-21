#!/usr/bin/env node
/**
 * dev — multi-server manager for the citadel workspace.
 *
 * Why: the stack now runs on Node 24 + Next 16.3, whose Turbopack dev
 * memory eviction keeps concurrent app servers affordable (MeyFoundry +
 * MeyAvatar together settled around 440MB + 400MB). Apps are worked on
 * side by side, so this tool tracks several dev servers at once instead
 * of enforcing one-at-a-time: `start` refuses only the app that is
 * already listening, and warns what else is running. Starts require
 * Node >= 24 — run under the nvm Node 24.18.0 this workspace is pinned
 * to (`nvm use 24.18.0`); status/stop work under any Node.
 *
 *   node scripts/dev.mjs                         # status table (app, port, pid)
 *   node scripts/dev.mjs start <slug> [<slug>…]  # start one or more apps
 *   node scripts/dev.mjs stop <slug>             # stop a server THIS tool started
 *   node scripts/dev.mjs stop-all                # stop tool-started servers only
 *
 * Slugs: projects.tsv rows (avatar, gateway, chess, delta, halo, ember…)
 * plus `matrix` for meymatrix/dev. Servers started elsewhere (agent
 * shells, manual nohup) are reported but never killed by this tool.
 * Pids/logs live in .dev-servers/ (gitignored), one file per slug.
 *
 * SHARED-LOCALHOST COOKIE JAR (session-drop hazard): every seat app on
 * localhost shares ONE cookie host — ports do not partition cookies, and
 * the session cookie name (`sb-<project-ref>-auth-token`) is identical
 * across apps on the one Supabase project. Parallel localhost seat apps
 * therefore share a session: sign in on app A and app B looks signed in;
 * token rotation/sign-out on B can HALF-LOGGED-OUT drop A's proof
 * session mid-check. For parallel proof sessions prefer the fleet
 * hostnames (dev.<app>.meyempire.com — one host per app), or an isolated
 * browser profile per app. Per-app loopback hosts (<slug>.localhost) are
 * deliberately NOT wired here: dev.mjs spawns fixed root `dev:<slug>`
 * scripts with no hostname plumbing, binding a loopback alias would cut
 * LAN/phone access, and the shared project's OAuth redirect allowlist
 * does not cover arbitrary *.localhost origins — discriminating-test
 * recipe lives in the mey-verify-loop skill.
 */
import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const stateDir = join(root, ".dev-servers");

function readText(p) {
  try { return readFileSync(p, "utf8"); } catch { return ""; }
}

function apps() {
  const rows = readFileSync(join(root, "scripts/projects.tsv"), "utf8")
    .split("\n").filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [slug, dir] = l.split("\t"); return { slug, dir }; });
  rows.push({ slug: "matrix", dir: "meymatrix/dev" });
  return rows.map((a) => {
    const pkg = JSON.parse(readText(join(root, a.dir, "package.json")) || "{}");
    const m = (pkg.scripts?.dev ?? "").match(/--port\s+(\d+)/);
    return { ...a, port: m ? Number(m[1]) : null };
  });
}

function listening() {
  const byPort = new Map();
  try {
    const out = execFileSync("ss", ["-ltnp"], { encoding: "utf8" });
    for (const line of out.split("\n")) {
      const m = line.match(/:(\d+)\s+\*:\*.*pid=(\d+)/);
      if (m) byPort.set(Number(m[1]), m[2]);
    }
  } catch { /* ss unavailable */ }
  return byPort;
}

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

/** Kill a detached group leader's whole tree (pnpm wrapper + next child). */
function killTree(pid, sig) {
  try { process.kill(-pid, sig); return true; }
  catch { try { process.kill(pid, sig); return true; } catch { return false; } }
}

function readState(slug) {
  const p = join(stateDir, `${slug}.pid`);
  return existsSync(p) ? Number(readText(p).trim()) : null;
}

function status() {
  const live = listening();
  const rows = apps().map((a) => {
    const pid = a.port ? live.get(a.port) : undefined;
    const tracked = readState(a.slug);
    return { ...a, pid: pid ?? null, trackedByTool: tracked !== null && alive(tracked) };
  });
  for (const r of rows) {
    console.log(`${r.pid ? "●" : "○"} ${r.slug.padEnd(10)} :${r.port ?? "—"}  ${r.dir}${r.pid ? `  pid ${r.pid}${r.trackedByTool ? " (this tool)" : ""}` : ""}`);
  }
  const running = rows.filter((r) => r.pid);
  console.log(`\n${running.length} dev server(s) listening.`);
  return rows;
}

const [cmd, arg] = process.argv.slice(2);

/* Root package script suffixes don't always match registry slugs
 * (`dev:avatar` runs the `meyavatar` row), and short names (`avatar`)
 * are how owners actually type them — resolve both to the registry slug
 * and spawn the real root script. */
const SCRIPT_SUFFIX = { meyavatar: "avatar", meygateway: "gateway", meychess: "chess", meyember: "ember", meyhero: "hero" };
function resolveSlug(all, name) {
  return all.find((a) => a.slug === name || a.slug === `mey${name}`)?.slug ?? name;
}

if (!cmd || cmd === "status") {
  status();
} else if (cmd === "start") {
  /* Owner law (Dec 21): no dev servers on this PC (citadel). Dev runs on
   * the distributed fleet only. This tool's start is retired — status
   * and stop keep working so locally-started leftovers can be cleaned
   * up. Start fleet-side instead: node scripts/fleet.mjs start <slug>. */
  console.error(`refusing to start on citadel (owner PC): dev servers run on the fleet only. Use: node scripts/fleet.mjs start <slug> — or open https://dev.<app>.meyempire.com`);
  process.exit(1);
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 24) {
    console.error(`refusing to start under Node ${process.version}: the citadel stack runs on Node 24 (nvm install 24.18.0 && nvm use 24.18.0).`);
    process.exit(1);
  }
  const all = apps();
  const raws = process.argv.slice(3).filter((a) => !a.startsWith("--"));
  if (!raws.length) {
    console.error(`usage: node scripts/dev.mjs start <slug> [<slug>…] — known: ${all.map((a) => a.slug).join(", ")}`);
    process.exit(1);
  }
  const targets = raws.map((raw) => {
    const slug = resolveSlug(all, raw);
    const target = all.find((a) => a.slug === slug);
    if (!target) {
      console.error(`unknown app "${raw}" — known: ${all.map((a) => a.slug).join(", ")}`);
      process.exit(1);
    }
    return { slug, target };
  });
  const live = listening();
  const running = all.filter((a) => a.port && live.has(a.port) && !targets.some(({ slug }) => slug === a.slug));
  if (running.length) {
    console.log(`note: already running alongside — ${running.map((b) => `${b.slug} :${b.port}`).join(", ")}`);
  }
  mkdirSync(stateDir, { recursive: true });
  let failures = 0;
  for (const { slug, target } of targets) {
    if (target.port && live.has(target.port)) {
      console.error(`refusing to start ${slug}: already listening on :${target.port} pid ${live.get(target.port)} (stop it first if a restart is wanted)`);
      failures += 1;
      continue;
    }
    if (!target.port) {
      console.error(`${slug} has no --port in its dev script; start it manually.`);
      failures += 1;
      continue;
    }
    const logPath = join(stateDir, `${slug}.log`);
    // Log via a real file fd, NOT a pipe: a piped stderr keeps this parent
    // process's event loop alive forever (round 12 trace: `start` never
    // returned). The child inherits the fd; the parent exits immediately.
    const logFd = openSync(logPath, "a");
    const child = spawn("pnpm", [`dev:${SCRIPT_SUFFIX[slug] ?? slug}`], {
      cwd: root,
      detached: true,
      stdio: ["ignore", "ignore", logFd],
    });
    try { writeFileSync(logFd, `\n--- start ${slug} pid ${child.pid} ${new Date().toISOString()} ---\n`); } catch { /* best-effort */ }
    child.unref();
    writeFileSync(join(stateDir, `${slug}.pid`), String(child.pid));
    live.set(target.port, String(child.pid));
    console.log(`started ${slug} (wrapper pid ${child.pid}) on :${target.port} — log: ${logPath}`);
    if (process.argv.includes("--wait")) {
      const deadline = Date.now() + 90_000;
      let ready = false;
      while (Date.now() < deadline) {
        try {
          const r = await fetch(`http://localhost:${target.port}/`, { signal: AbortSignal.timeout(3000) });
          if (r.ok) { ready = true; break; }
        } catch { /* not up yet */ }
        await new Promise((res) => setTimeout(res, 2000));
      }
      console.log(ready ? `ready: http://localhost:${target.port}` : `timed out waiting for :${target.port} — see ${logPath}`);
      if (!ready) process.exit(1);
    }
    console.log(`stop with: node scripts/dev.mjs stop ${slug}`);
  }
  if (failures) process.exit(1);
} else if (cmd === "stop" || cmd === "stop-all") {
  const slugs = cmd === "stop-all" ? apps().map((a) => a.slug) : [resolveSlug(apps(), arg)];
  let stopped = 0;
  for (const slug of slugs) {
    const pid = readState(slug);
    if (!pid) continue;
    if (!alive(pid)) {
      console.log(`${slug}: pid ${pid} already gone`);
    } else {
      killTree(pid, "SIGTERM");
      const deadline = Date.now() + 5000;
      while (alive(pid) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 250));
      if (alive(pid)) { killTree(pid, "SIGKILL"); console.log(`stopped ${slug} (pid ${pid}, SIGKILL after SIGTERM timeout)`); }
      else console.log(`stopped ${slug} (pid ${pid}, tree)`);
      stopped += 1;
    }
    rmSync(join(stateDir, `${slug}.pid`), { force: true });
  }
  if (!stopped) console.log("nothing tool-started is running (servers started elsewhere are left alone — stop by pid from `node scripts/dev.mjs`).");
} else {
  console.error(`usage: node scripts/dev.mjs [status] | start <slug> | stop <slug> | stop-all`);
  process.exit(1);
}
