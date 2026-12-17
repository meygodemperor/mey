#!/usr/bin/env node
/**
 * Seed the MeyFoundry demo auth users with the fixed UUIDs their
 * profiles link to, then link the profiles by slug. Reads
 * SUPABASE_SERVICE_ROLE_KEY from this app's .env.local; values are
 * never printed.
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
if (!url || !service) { console.error("missing Supabase env in meyfoundry/web/.env.local"); process.exit(1); }

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  { id: "f1f1f1f1-f1f1-41f1-81f1-f1f1f1f1f1f1", email: "mina@meyfoundry.demo", password: "foundry-forge-66", slug: "mina-hart" },
  { id: "f2f2f2f2-f2f2-42f2-82f2-f2f2f2f2f2f2", email: "juno@meyfoundry.demo", password: "foundry-forge-66", slug: "juno-vale" },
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
    .from("meyfoundry_profiles")
    .update({ user_id: u.id })
    .eq("slug", u.slug);
  if (linkError) { console.error(`link failed ${u.slug}: ${linkError.message}`); process.exit(1); }
  console.log(`linked profile ${u.slug} → ${u.id}`);
}
