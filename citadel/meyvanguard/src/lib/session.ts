import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Session hero resolution for route handlers: the signed-in user, and
 * their meyvanguard_heroes profile. Brand-new seats get a profile on
 * first action (rank C Recruit, name from their email handle) so votes
 * and progress always attach to a real hero row.
 */

export interface SessionHero {
  userId: string;
  heroId: string;
  name: string;
  handle: string;
  rank: string;
}

function db(): Promise<SupabaseClient> {
  return createServerSupabaseClient();
}

export async function heroByUserId(userId: string): Promise<SessionHero | null> {
  const sb = await db();
  const { data } = await sb
    .from("meyvanguard_heroes")
    .select("id, name, handle, rank")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return { userId, heroId: data.id, name: data.name, handle: data.handle, rank: data.rank };
}

function prettify(local: string): string {
  const words = local.replace(/[._-]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const nice = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return nice || "New Hero";
}

export async function sessionHero(): Promise<SessionHero | null> {
  const sb = await db();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const existing = await heroByUserId(data.user.id);
  if (existing) return existing;

  const local = (data.user.email ?? "hero").split("@")[0].replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const slug = `${local || "hero"}-${data.user.id.slice(0, 4)}`;
  const { data: created, error } = await sb
    .from("meyvanguard_heroes")
    .insert({
      user_id: data.user.id,
      slug,
      name: prettify(local || "hero"),
      handle: `@${local || "hero"}`,
      town: "",
      rank: "C",
      skill: "",
      looking_for: "",
    })
    .select("id, name, handle, rank")
    .maybeSingle();
  if (error || !created) return null;
  return { userId: data.user.id, heroId: created.id, name: created.name, handle: created.handle, rank: created.rank };
}
