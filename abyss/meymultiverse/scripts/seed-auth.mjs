#!/usr/bin/env node
/**
 * Seed the demo auth user demo-seats.ts lists, with the fixed UUID the
 * Starter Chart membership carries. Reads SUPABASE_SERVICE_ROLE_KEY + the
 * publishable key from this app's .env.local; values never printed.
 * Idempotent: an existing user is found by email and left as-is.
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
  // The Keeper — owner membership of the Starter Chart workspace
  // (seed_a migration carries this same UUID).
  { id: "66666666-6666-4666-8666-666666666666", email: "keeper@meymultiverse.demo", password: "multiverse-hero-66" },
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
