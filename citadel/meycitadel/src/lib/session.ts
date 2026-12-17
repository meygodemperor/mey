import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProfileRow } from "./board-types";

/**
 * Session profile resolution: the signed-in user and their
 * meycitadel_profiles row. Demo seats link to seeded profiles by slug
 * (scripts/seed-auth.mjs); brand-new signups receive a guest profile on
 * first action. Mutations run through route handlers with the service
 * client after this check — RLS still guards every direct client read.
 */

export function svc(): SupabaseClient {
  return createServiceSupabaseClient();
}

export async function profileByUserId(userId: string): Promise<ProfileRow | null> {
  const { data } = await svc()
    .from("meycitadel_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

function prettify(local: string): string {
  const words = local.replace(/[._-]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const nice = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return nice || "New Guest";
}

export async function sessionProfile(): Promise<{ userId: string; profile: ProfileRow } | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const existing = await profileByUserId(data.user.id);
  if (existing) return { userId: data.user.id, profile: existing };

  const local = (data.user.email ?? "guest").split("@")[0].replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const base = local || "guest";
  const slug = `${base}-${data.user.id.replace(/-/g, "").slice(0, 6)}`;
  const handle = `@${base}`;
  const { data: created, error } = await svc()
    .from("meycitadel_profiles")
    .insert({
      user_id: data.user.id,
      slug,
      handle,
      display_name: prettify(base),
      kind: "guest",
      bio: "",
      home_city: "",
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
