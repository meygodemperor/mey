#!/usr/bin/env node
/**
 * Seed the MeyHero demo auth users with the fixed UUIDs their hero
 * profiles link to, then link the profiles. Reads
 * SUPABASE_SERVICE_ROLE_KEY + the publishable key from
 * meyhero/.env.local; values are never printed.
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
if (!url || !service) { console.error("missing Supabase env in meyhero/.env.local"); process.exit(1); }

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  { id: "77777777-7777-4777-8777-777777777777", email: "adaeze@meyhero.demo", password: "meyhero-hero-66", slug: "adaeze-o" },
  { id: "88888888-8888-4888-8888-888888888888", email: "tunde@meyhero.demo", password: "meyhero-hero-66", slug: "tunde-b" },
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
    .from("meyhero_profiles")
    .update({ user_id: u.id })
    .eq("slug", u.slug);
  if (linkError) { console.error(`link failed ${u.slug}: ${linkError.message}`); process.exit(1); }
  console.log(`linked profile ${u.slug} → ${u.id}`);
}
