#!/usr/bin/env node
/**
 * Seed the MeyCitadel demo auth users (guest Nala + keeper Siya) with
 * fixed UUIDs on the app's unique citadel prefix, then link the seeded
 * profiles (nala-g / siya-k) to them. Reads SUPABASE_SERVICE_ROLE_KEY
 * from this app's .env.local; values never printed. Idempotent:
 * existing users are found by email and left as-is.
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
  { id: "c17ac17a-c17a-417a-817a-c17ac17ac17a", email: "nala@meycitadel.demo", password: "citadel-hero-66", slug: "nala-g" },
  { id: "c17bc17b-c17b-417b-817b-c17bc17bc17b", email: "siya@meycitadel.demo", password: "citadel-hero-66", slug: "siya-k" },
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
    .from("meycitadel_profiles")
    .update({ user_id: u.id })
    .eq("slug", u.slug);
  if (linkError) { console.error(`link failed ${u.slug}: ${linkError.message}`); process.exit(1); }
  console.log(`linked profile ${u.slug} → ${u.id}`);
}
