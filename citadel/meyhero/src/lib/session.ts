import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProfileRow } from "./types";

/**
 * Session hero resolution: the signed-in user and their meyhero_profiles
 * row. Brand-new seats get a profile on first action (Guardian path,
 * handle from their email) so logging/attesting always attaches to a
 * real hero row — same contract as MeyVanguard's session hero.
 */

export function svc(): SupabaseClient {
  return createServiceSupabaseClient();
}

export async function heroByUserId(userId: string): Promise<ProfileRow | null> {
  const { data } = await svc()
    .from("meyhero_profiles")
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

export async function sessionHero(): Promise<{ userId: string; hero: ProfileRow } | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const existing = await heroByUserId(data.user.id);
  if (existing) return { userId: data.user.id, hero: existing };

  const local = (data.user.email ?? "hero").split("@")[0].replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const base = local || "hero";
  const slug = `${base}-${data.user.id.slice(0, 4)}`;
  const handle = `@${base}`;
  const { data: created, error } = await svc()
    .from("meyhero_profiles")
    .insert({
      user_id: data.user.id,
      slug,
      handle,
      display_name: prettify(base),
      city: "",
      path: "Guardian",
      bio: "",
    })
    .select("*")
    .maybeSingle();
  if (error || !created) return null;
  return { userId: data.user.id, hero: created as ProfileRow };
}

/** Signed-out-safe read for server pages (no auto-create). */
export async function myHero(): Promise<ProfileRow | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  return heroByUserId(data.user.id);
}
