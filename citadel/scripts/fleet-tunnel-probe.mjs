#!/usr/bin/env node
/**
 * fleet-tunnel-probe — runs on the VPS only (systemd user timer, 1/min).
 * For every app the wake daemon considers recently touched (<10 min) and
 * not currently starting, HTTP-probe the tunnel port nginx points at. A
 * stale tunnel still accepts TCP long after its node died, so only a real
 * HTTP round-trip distinguishes "serving" from "listening but dead".
 * Probes run in parallel with a generous timeout: a Pi dev server on a
 * cold compile can take >6s to answer its first page, and a false stale
 * alert is worse than a slow true one.
 */
import { readdirSync, readFileSync } from "node:fs";

const TOPIC = process.env.FLEET_NTFY_TOPIC || "https://dev.meyempire.com/ntfy/mey-fleet";
const CONF_DIR = "/etc/nginx/conf.d";
const HOT_MS = 600000;
const PROBE_TIMEOUT_MS = 20000;

async function notify(msg) {
  try {
    await fetch(TOPIC, { method: "POST", body: msg, signal: AbortSignal.timeout(8000) });
  } catch { /* log anyway */ }
  console.log(`[fleet-tunnel-probe] ALERT ${msg}`);
}

async function main() {
  let state;
  try {
    const res = await fetch("http://127.0.0.1:8311/state", { signal: AbortSignal.timeout(5000) });
    state = await res.json();
  } catch (e) {
    console.log(`[fleet-tunnel-probe] wake daemon state unreachable: ${e?.message || e}`);
    return;
  }
  const lastSeen = state.lastSeen || {};
  const starting = new Set(state.starting || []);
  const jobs = [];
  for (const file of readdirSync(CONF_DIR)) {
    const m = file.match(/^fleet-([\w-]+)\.conf$/);
    if (!m) continue;
    const slug = m[1];
    if (starting.has(slug)) continue; // mid-wake: silence is correct
    const seen = lastSeen[slug] || 0;
    if (Date.now() - seen > HOT_MS) continue; // cold apps: silence is correct
    let port = null;
    try {
      const body = readFileSync(`${CONF_DIR}/${file}`, "utf8");
      port = body.match(/server 127\.0\.0\.1:(\d+);/)?.[1] || null;
    } catch { /* skip unreadable conf */ }
    if (!port) continue;
    jobs.push({ slug, port });
  }
  const results = await Promise.allSettled(
    jobs.map(async (j) => {
      await fetch(`http://127.0.0.1:${j.port}/`, {
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
        redirect: "manual",
      });
      return j.slug;
    }),
  );
  let failed = 0;
  for (let i = 0; i < results.length; i += 1) {
    if (results[i].status === "rejected") {
      failed += 1;
      const j = jobs[i];
      await notify(`tunnel stale for ${j.slug} (port ${j.port}) on vps — app unresponsive`);
    }
  }
  console.log(`[fleet-tunnel-probe] probed ${jobs.length} hot tunnel(s), ${failed} failed`);
}

main();
