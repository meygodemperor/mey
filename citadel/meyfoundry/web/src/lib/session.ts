import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProfileRow } from "./board-types";

/**
 * Session profile resolution: the signed-in user and their
 * meyfoundry_profiles row. Brand-new seats get a hero profile on
 * first action (slug from their email) so orders and loadouts always
 * attach to a real factory row — the MeyHero session contract.
 */

export function svc(): SupabaseClient {
  return createServiceSupabaseClient();
}

/**
 * Profile reads/writes prefer the service client, but fall back to the
 * caller's session client when the service key is absent from this
 * process env (RLS allows own-row insert + public profile reads, so
 * the session client is sufficient — and keeps long-running dev
 * servers started before the key landed honest instead of half-blind).
 */
export async function profileDb(): Promise<SupabaseClient> {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      return createServiceSupabaseClient();
    } catch {
      return createServerSupabaseClient();
    }
  }
  return createServerSupabaseClient();
}

export async function profileByUserId(userId: string): Promise<ProfileRow | null> {
  const db = await profileDb();
  const { data } = await db
    .from("meyfoundry_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

function prettify(local: string): string {
  const words = local.replace(/[._-]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const nice = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return nice || "New Hero";
}

export async function sessionProfile(): Promise<{ userId: string; profile: ProfileRow } | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const existing = await profileByUserId(data.user.id);
  if (existing) return { userId: data.user.id, profile: existing };

  const local = (data.user.email ?? "hero").split("@")[0].replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const base = local || "hero";
  const slug = `${base}-${data.user.id.slice(0, 4)}`;
  const db = await profileDb();
  const { data: created, error } = await db
    .from("meyfoundry_profiles")
    .insert({
      user_id: data.user.id,
      slug,
      display_name: prettify(base),
      role: "hero",
      bio: "",
    })
    .select("*")
    .maybeSingle();
  if (error || !created) return null;
  return { userId: data.user.id, profile: created as ProfileRow };
}

/** Signed-out-safe read for server pages (no auto-create). */
export async function myProfile(): Promise<ProfileRow | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  return profileByUserId(data.user.id);
}
