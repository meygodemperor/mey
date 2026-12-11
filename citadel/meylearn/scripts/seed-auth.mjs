#!/usr/bin/env node
/**
 * Seed the MeyLearn demo auth users with the fixed UUIDs the migration
 * seeded profiles for. Reads SUPABASE_SERVICE_ROLE_KEY + the publishable
 * key from meylearn/.env.local; values are never printed.
 * Idempotent: existing users are found by email and left as-is.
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
if (!url || !service) { console.error("missing Supabase env in meylearn/.env.local"); process.exit(1); }

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  { id: "11111111-1111-4111-8111-111111111111", email: "learner@meylearn.demo", password: "meylearn-demo-11" },
  { id: "22222222-2222-4222-8222-222222222222", email: "mentor@meylearn.demo", password: "meylearn-demo-22" },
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
