import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProfileRow } from "./types";

/**
 * Session profile resolution: the signed-in user and their
 * meyagency_profiles row. Brand-new seats get a profile on first action
 * (handle from their email) plus the one-time Ember Season faucet grant
 * (500 pts, in-app only) — the grant-once partial index makes a replayed
 * grant harmless.
 */

export const FAUCET_POINTS = 500;

export function svc(): SupabaseClient {
  return createServiceSupabaseClient();
}

export async function profileByUserId(userId: string): Promise<ProfileRow | null> {
  const { data } = await svc()
    .from("meyagency_profiles")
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

async function grantFaucet(profileId: string): Promise<void> {
  const { error } = await svc().from("meyagency_ledger").insert({
    profile_id: profileId,
    kind: "grant",
    points: FAUCET_POINTS,
    note: "Welcome grant — Ember Season faucet",
  });
  // grant-once index: a replayed grant is a unique violation, harmless.
  if (error && error.code !== "23505") {
    // best-effort: the profile still works; balance reads stay correct
  }
}

export async function sessionProfile(): Promise<{ userId: string; profile: ProfileRow } | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const existing = await profileByUserId(data.user.id);
  if (existing) return { userId: data.user.id, profile: existing };

  const local = (data.user.email ?? "hero").split("@")[0].replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const base = local || "hero";
  const slug = `${base}-${data.user.id.replace(/-/g, "").slice(0, 6)}`;
  const handle = `@${base}`;
  const { data: created, error } = await svc()
    .from("meyagency_profiles")
    .insert({
      user_id: data.user.id,
      slug,
      handle,
      display_name: prettify(base),
      city: "",
      kind: "hero",
      bio: "",
    })
    .select("*")
    .maybeSingle();
  if (error || !created) return null;
  const profile = created as ProfileRow;
  await grantFaucet(profile.id);
  return { userId: data.user.id, profile };
}

/** Signed-out-safe read for server pages (no auto-create). */
export async function myProfile(): Promise<ProfileRow | null> {
  const sb = await createServerSupabaseClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  return profileByUserId(data.user.id);
}
