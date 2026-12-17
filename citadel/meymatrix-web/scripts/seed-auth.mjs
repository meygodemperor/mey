#!/usr/bin/env node
/**
 * Seed the MeyMatrix demo auth users with the fixed UUIDs the seed
 * migration seeded profiles for (decade01 = trainee Ada Voss,
 * decade02 = coach Merritt — this app's allocated pair on the shared
 * Supabase project, verified unique by scripts/check-seed-uuids.mjs).
 * Reads SUPABASE_SERVICE_ROLE_KEY + the publishable key from
 * meymatrix-web/.env.local; values are never printed.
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
if (!url || !service) { console.error("missing Supabase env in meymatrix-web/.env.local"); process.exit(1); }

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  { id: "decade01-deca-4de1-8de1-000000000001", email: "trainee@meymatrix.demo", password: "meymatrix-demo-66" },
  { id: "decade02-deca-4de2-8de2-000000000002", email: "coach@meymatrix.demo", password: "meymatrix-demo-66" },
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
