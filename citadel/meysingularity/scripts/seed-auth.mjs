#!/usr/bin/env node
/**
 * Seed the demo auth users demo-seats.ts lists, with fixed UUIDs the
 * meysingularity_profiles rows link to, then upsert those profiles.
 * Reads SUPABASE_SERVICE_ROLE_KEY from this app's .env.local; values
 * never printed. Idempotent: existing users are found by email and
 * profiles are upserted.
 *
 * UUID prefix 9191… is allocated to MeySingularity (shared-project law:
 * unique per app — see scripts/check-seed-uuids.mjs).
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

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  { id: "91919191-9191-4191-9191-919191919191", email: "rin@meysingularity.demo", password: "singularity-hero-66", role: "researcher", displayName: "Rin — Researcher" },
  { id: "91919191-9191-4191-9191-919191919192", email: "val@meysingularity.demo", password: "singularity-hero-66", role: "reviewer", displayName: "Val — Reviewer" },
];

for (const u of USERS) {
  const { data: created, error } = await admin.auth.admin.createUser({
    id: u.id, email: u.email, password: u.password, email_confirm: true,
  });
  if (!error) {
    console.log(`created ${u.email} id-matches=${created.user.id === u.id}`);
  } else {
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const found = list?.users?.find((x) => x.email === u.email);
    if (found) console.log(`exists ${u.email} id-matches=${found.id === u.id}`);
    else { console.error(`failed ${u.email}: ${error.message}`); process.exit(1); }
  }
  const { error: linkError } = await admin
    .from("meysingularity_profiles")
    .upsert({ id: u.id, role: u.role, display_name: u.displayName });
  if (linkError) { console.error(`profile link failed ${u.email}: ${linkError.message}`); process.exit(1); }
  console.log(`linked profile ${u.email} → ${u.id}`);
}
