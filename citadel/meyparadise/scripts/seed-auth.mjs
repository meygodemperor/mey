#!/usr/bin/env node
/**
 * Seed the demo auth users demo-seats.ts lists, with fixed UUIDs the
 * app's demo profiles link to. Reads SUPABASE_SERVICE_ROLE_KEY + the
 * publishable key from this app's .env.local; values never printed.
 * Idempotent: existing users are found by email and left as-is.
 *
 * MeyParadise ids below are this app''s allocated per-app prefix
 * (owner first, household member second).
 * The meyparadise_profiles seed rows link to these user ids — run
 * this script BEFORE applying the seed-home migration.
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
  { id: "a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1", email: "owner@meyparadise.demo", password: "paradise-hero-66" },
  { id: "b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2", email: "member@meyparadise.demo", password: "paradise-hero-66" },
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
