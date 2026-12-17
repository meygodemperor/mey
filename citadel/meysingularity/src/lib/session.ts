import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * Lab session resolution: the signed-in user and their
 * meysingularity_profiles row. Brand-new seats (email signup) get a
 * researcher profile on first action so every recorded row can carry
 * a NOT NULL attribution FK. Demo researcher/reviewer profiles are
 * seeded by scripts/seed-auth.mjs.
 */

export interface SessionProfile {
  userId: string;
  profileId: string;
  role: "researcher" | "reviewer";
  displayName: string;
}

async function sb() {
  return createServerSupabaseClient();
}

export async function sessionProfile(): Promise<SessionProfile | null> {
  const client = await sb();
  const { data } = await client.auth.getUser();
  if (!data.user) return null;
  const { data: row } = await client
    .from("meysingularity_profiles")
    .select("id, role, display_name")
    .eq("id", data.user.id)
    .maybeSingle();
  if (row) {
    return {
      userId: data.user.id,
      profileId: row.id as string,
      role: row.role as SessionProfile["role"],
      displayName: (row.display_name as string) || data.user.email || "Researcher",
    };
  }
  // First action for a brand-new seat: mint the profile row.
  const handle = (data.user.email ?? "researcher").split("@")[0].replace(/[.-]/g, " ");
  const name = handle.charAt(0).toUpperCase() + handle.slice(1);
  const { data: created, error } = await client
    .from("meysingularity_profiles")
    .insert({ id: data.user.id, role: "researcher", display_name: name })
    .select("id, role, display_name")
    .single();
  if (error || !created) return null;
  return {
    userId: data.user.id,
    profileId: created.id as string,
    role: created.role as SessionProfile["role"],
    displayName: (created.display_name as string) || name,
  };
}
