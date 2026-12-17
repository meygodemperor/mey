#!/usr/bin/env node
/**
 * Prove the eval trend derivation end-to-end against the live rows:
 * fetch every attributed score for each eval set (service role,
 * read-only), recompute the per-round means with the same arithmetic
 * as src/lib/lab-math.ts (roundMeans), and print them. Also proves
 * journal tag search (virtue_tags contains) and charter versioning
 * (highest version per doc). Values are derived, never stored.
 *
 *   node scripts/prove-trends.mjs
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !service) { console.error("missing Supabase env in meysingularity/.env.local"); process.exit(1); }
const sb = createClient(url, service, { auth: { persistSession: false } });

function roundMeans(scores) {
  const byRound = new Map();
  for (const s of scores) {
    const cur = byRound.get(s.round) ?? { sum: 0, n: 0 };
    cur.sum += Number(s.score);
    cur.n += 1;
    byRound.set(s.round, cur);
  }
  return [...byRound.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, { sum, n }]) => ({ round, n, mean: Math.round((sum / n) * 100) / 100 }));
}

const { data: sets, error: setsErr } = await sb
  .from("meysingularity_eval_sets")
  .select("id, title");
if (setsErr) { console.error(setsErr.message); process.exit(1); }

for (const set of sets ?? []) {
  const { data: scores } = await sb
    .from("meysingularity_eval_scores")
    .select("score, round, scored_by")
    .eq("eval_set_id", set.id)
    .order("round");
  const unattributed = (scores ?? []).filter((s) => !s.scored_by).length;
  const trend = roundMeans(scores ?? []);
  console.log(`${set.title}: ${trend.map((r) => `R${r.round} mean=${r.mean} (n=${r.n})`).join(" → ")}`);
  console.log(`  attributed=${(scores ?? []).length - unattributed}/${(scores ?? []).length} unattributed=${unattributed}`);
}

const { data: honesty } = await sb
  .from("meysingularity_journal_turns")
  .select("id")
  .contains("virtue_tags", ["honesty"]);
console.log(`journal tag search virtue_tags∋honesty → ${(honesty ?? []).length} turns`);

const { data: revs } = await sb
  .from("meysingularity_charter_revisions")
  .select("charter_id, version, title")
  .order("version");
const byDoc = new Map();
for (const r of revs ?? []) {
  const cur = byDoc.get(r.charter_id) ?? [];
  cur.push(r);
  byDoc.set(r.charter_id, cur);
}
for (const [docId, list] of byDoc) {
  const current = list.reduce((best, r) => (r.version > best.version ? r : best), list[0]);
  console.log(`charter ${docId.slice(0, 8)}… versions=[${list.map((r) => r.version).join(",")}] current=v${current.version} (${current.title})`);
}
