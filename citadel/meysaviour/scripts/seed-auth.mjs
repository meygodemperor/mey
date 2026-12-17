#!/usr/bin/env node
/**
 * Seed the demo auth users demo-seats.ts lists, with fixed UUIDs the
 * app's demo profiles link to. Reads SUPABASE_SERVICE_ROLE_KEY + the
 * publishable key from this app's .env.local; values never printed.
 * Idempotent: existing users are found by email and left as-is.
 *
 * Before seeding: replace the placeholder UUIDs below with the ids the
 * demo profiles carry, and — if the app links profiles to users (e.g.
 * a heroes table with user_id) — add the link update per user here,
 * modelled on meyvanguard/scripts/seed-auth.mjs.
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
if (!url || !service) { console.error("missing Supabase env in .env.local"); process.exit(1); }

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  // Ids match the seeded meysaviour_profiles rows (d15a/d15b prefixes are
  // MeySaviour's allocation on the shared project — see demo-seats.ts).
  { id: "d15ad15a-d15a-415a-815a-d15ad15ad15a", email: "coordinator@meysaviour.demo", password: "saviour-hero-66" },
  { id: "d15bd15b-d15b-415b-815b-d15bd15bd15b", email: "responder@meysaviour.demo", password: "saviour-hero-66" },
];

for (const u of USERS) {
  const { data: created, error } = await admin.auth.admin.createUser({
    id: u.id, email: u.email, password: u.password, email_confirm: true,
  });
  if (!error) {
    console.log(`created ${u.email} id-matches=${created.user.id === u.id}`);
    continue;
  }
  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const found = list?.users?.find((x) => x.email === u.email);
  if (found) console.log(`exists ${u.email} id-matches=${found.id === u.id}`);
  else { console.error(`failed ${u.email}: ${error.message}`); process.exit(1); }
}
