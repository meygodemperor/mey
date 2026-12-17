/**
 * Server-side reads for Server Components — session client, RLS applies.
 * Mutations never happen here; they go through /api route handlers.
 */
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type {
  Design,
  DesignPart,
  Mission,
  MissionPhase,
  Part,
  Profile,
  ResearchEntry,
  Simulation,
  World,
} from "./board-types";

export async function requireSeat(): Promise<{ client: SupabaseClient; user: User; profile: Profile }> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect("/login?next=/dashboard");
  const { data: profile } = await client
    .from("meygalaxy_profiles")
    .select("id,role,display_name")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profile) {
    // First sign-in for a real account: mint the default researcher profile.
    const { data: made } = await client
      .from("meygalaxy_profiles")
      .insert({ id: data.user.id, role: "researcher", display_name: data.user.email ?? "Researcher" })
      .select("id,role,display_name")
      .maybeSingle();
    if (!made) redirect("/login?next=/dashboard");
    return { client, user: data.user, profile: made as Profile };
  }
  return { client, user: data.user, profile: profile as Profile };
}

export async function loadWorlds(client: SupabaseClient): Promise<World[]> {
  const { data } = await client.from("meygalaxy_worlds").select("*").order("created_at");
  const rows = (data ?? []) as World[];
  // Catalogue snapshot first (by diameter desc, unknowns last), then user rows.
  const byDiameter = (a: World, b: World) => (b.diameter_km ?? -1) - (a.diameter_km ?? -1);
  return [
    ...rows.filter((w) => w.kind === "catalogue").sort(byDiameter),
    ...rows.filter((w) => w.kind === "user").sort((a, b) => a.name.localeCompare(b.name)),
  ];
}

export async function loadParts(client: SupabaseClient): Promise<Part[]> {
  const { data } = await client.from("meygalaxy_parts").select("*").order("name");
  return (data ?? []) as Part[];
}

export async function loadDesigns(client: SupabaseClient): Promise<Design[]> {
  const { data } = await client
    .from("meygalaxy_designs")
    .select("*")
    .order("name")
    .order("revision");
  return (data ?? []) as Design[];
}

export async function loadDesignParts(client: SupabaseClient): Promise<DesignPart[]> {
  const { data } = await client.from("meygalaxy_design_parts").select("*");
  return (data ?? []) as DesignPart[];
}

export async function loadMissions(client: SupabaseClient): Promise<Mission[]> {
  const { data } = await client.from("meygalaxy_missions").select("*").order("created_at", { ascending: false });
  return (data ?? []) as Mission[];
}

export async function loadPhases(client: SupabaseClient): Promise<MissionPhase[]> {
  const { data } = await client.from("meygalaxy_mission_phases").select("*").order("seq");
  return (data ?? []) as MissionPhase[];
}

export async function loadSimulations(client: SupabaseClient): Promise<Simulation[]> {
  const { data } = await client
    .from("meygalaxy_simulations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(60);
  return (data ?? []) as Simulation[];
}

export async function loadResearch(client: SupabaseClient): Promise<ResearchEntry[]> {
  const [{ data: entries }, { data: profiles }] = await Promise.all([
    client.from("meygalaxy_research").select("*").order("created_at", { ascending: false }),
    client.from("meygalaxy_profiles").select("id,display_name"),
  ]);
  const names = new Map(((profiles ?? []) as Profile[]).map((p) => [p.id, p.display_name]));
  return ((entries ?? []) as Omit<ResearchEntry, "author_name">[]).map((e) => ({
    ...e,
    author_name: names.get(e.author_id) ?? "Unknown seat",
  }));
}
