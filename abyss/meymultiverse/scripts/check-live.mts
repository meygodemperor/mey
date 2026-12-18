/**
 * Live checker probe: fetch the starter workspace's rows with the
 * service client (local .env.local; secret never printed) and run the
 * same pure checker the route handler runs. Expect: no findings.
 *   node --experimental-strip-types scripts/check-live.mts [workspaceId]
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { runChecker } from "../src/lib/checker.ts";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n").filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !service) { console.error("missing Supabase env"); process.exit(1); }
const client = createClient(url, service, { auth: { persistSession: false } });

const wsId = process.argv[2] ?? "a0000000-0000-4000-8000-000000000001";
const tables = [
  "meymultiverse_entries", "meymultiverse_characters", "meymultiverse_powers",
  "meymultiverse_grants", "meymultiverse_relationships", "meymultiverse_places",
  "meymultiverse_events", "meymultiverse_issues",
] as const;
const [{ data: ws }, { data: cal }, ...rest] = await Promise.all([
  client.from("meymultiverse_workspaces").select("*").eq("id", wsId).single(),
  client.from("meymultiverse_calendar").select("config").eq("workspace_id", wsId).maybeSingle(),
  ...tables.map((t) => client.from(t).select("*").eq("workspace_id", wsId)),
]);
if (!ws) { console.error("workspace not found"); process.exit(1); }
const by = Object.fromEntries(tables.map((t, i) => [t, rest[i].data ?? []]));
const findings = runChecker({
  pool: Number(ws.points_pool),
  calendar: (cal?.config ?? null) as never,
  entries: by.meymultiverse_entries as never,
  characters: by.meymultiverse_characters as never,
  powers: by.meymultiverse_powers as never,
  grants: by.meymultiverse_grants as never,
  relationships: by.meymultiverse_relationships as never,
  places: by.meymultiverse_places as never,
  events: by.meymultiverse_events as never,
  issues: by.meymultiverse_issues as never,
});
console.log(`workspace ${ws.name}: ${findings.length} finding(s)`);
for (const f of findings) console.log(` ${f.rule} ${f.message}`);
process.exit(findings.length ? 2 : 0);
