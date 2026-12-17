#!/usr/bin/env node
/**
 * Seed the MeyAgency demo auth users with fixed UUIDs, then link the
 * founding profiles (mara-v / juno-p / kit-a) to them. Reads
 * SUPABASE_SERVICE_ROLE_KEY + the publishable key from this app's
 * .env.local; values never printed. Idempotent: existing users are
 * found by email and left as-is.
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
  { id: "a6a1a6a1-a6a1-46a1-86a1-a6a1a6a1a6a1", email: "mara@meyagency.demo", password: "agency-hero-66", slug: "mara-v" },
  { id: "a6a2a6a2-a6a2-46a2-86a2-a6a2a6a2a6a2", email: "juno@meyagency.demo", password: "agency-hero-66", slug: "juno-p" },
  { id: "a6a3a6a3-a6a3-46a3-86a3-a6a3a6a3a6a3", email: "kit@meyagency.demo", password: "agency-hero-66", slug: "kit-a" },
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
    .from("meyagency_profiles")
    .update({ user_id: u.id })
    .eq("slug", u.slug);
  if (linkError) { console.error(`link failed ${u.slug}: ${linkError.message}`); process.exit(1); }
  console.log(`linked profile ${u.slug} → ${u.id}`);
}
