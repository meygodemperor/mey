/**
 * Server-side reads for Server Components — session client, RLS applies.
 * Mutations never happen here; they go through /api route handlers.
 * Client components import shapes from board-types.ts, never this module.
 */
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type {
  AssessmentRow,
  Catalogue,
  EnrolmentRow,
  Equipment,
  ImportRow,
  Profile,
  Programme,
  Scenario,
  SessionRow,
  Skill,
  Stage,
} from "./board-types";

export type { Profile };

/**
 * The signed-in seat, with profile ensured: first login after a fresh
 * signup materialises a trainee profile (RLS insert-own allows it);
 * demo profiles already exist from the seed migration.
 */
export async function requireSeat(): Promise<{
  client: SupabaseClient;
  user: User;
  profile: Profile;
}> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect("/login?next=/");
  const { data: profile } = await client
    .from("meymatrix_profiles")
    .select("id,display_name,role,coach_id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile) {
    return { client, user: data.user, profile: profile as Profile };
  }
  const displayName =
    (data.user.user_metadata?.display_name as string | undefined) ??
    data.user.email?.split("@")[0] ??
    "Trainee";
  const { data: created, error } = await client
    .from("meymatrix_profiles")
    .insert({ id: data.user.id, display_name: displayName, role: "trainee" })
    .select("id,display_name,role,coach_id")
    .maybeSingle();
  if (error || !created) redirect("/login?next=/");
  return { client, user: data.user, profile: created as Profile };
}

export async function loadCatalogue(client: SupabaseClient): Promise<Catalogue> {
  const [programmes, stages, skills, scenarios, links, equipment] = await Promise.all([
    client.from("meymatrix_programmes").select("*").order("sort"),
    client.from("meymatrix_programme_stages").select("*").order("sort"),
    client.from("meymatrix_skills").select("*").order("sort"),
    client.from("meymatrix_scenarios").select("*").order("sort"),
    client.from("meymatrix_scenario_skills").select("*"),
    client.from("meymatrix_equipment").select("*").order("sort"),
  ]);
  return {
    programmes: (programmes.data ?? []) as Programme[],
    stages: (stages.data ?? []) as Stage[],
    skills: (skills.data ?? []) as Skill[],
    scenarios: (scenarios.data ?? []) as Scenario[],
    scenarioSkills: links.data ?? [],
    equipment: (equipment.data ?? []) as Equipment[],
  };
}

export interface SeatBoard {
  profile: Profile;
  catalogue: Catalogue;
  sessions: SessionRow[];
  assessments: AssessmentRow[];
  imports: ImportRow[];
  enrolments: EnrolmentRow[];
  /** Trainees this coach can assess (empty for trainee seats). */
  coachTrainees: Profile[];
}

/** Everything a seat page needs in one round of reads (RLS-scoped). */
export async function loadSeatBoard(client: SupabaseClient, userId: string): Promise<SeatBoard> {
  const catalogue = await loadCatalogue(client);
  const [profileRes, sessionsRes, assessmentsRes, importsRes, enrolmentsRes] =
    await Promise.all([
      client
        .from("meymatrix_profiles")
        .select("id,display_name,role,coach_id")
        .eq("id", userId)
        .maybeSingle(),
      client
        .from("meymatrix_sessions")
        .select(
          "id,client_session_id,scenario_slug,skill_id,duration_sec,score,heart_rate_avg,heart_rate_max,attempts,source,played_at",
        )
        .eq("user_id", userId)
        .order("played_at", { ascending: true })
        .limit(500),
      client
        .from("meymatrix_assessments")
        .select("*")
        .or(`trainee_id.eq.${userId},assessor_id.eq.${userId}`)
        .order("created_at", { ascending: true }),
      client
        .from("meymatrix_imports")
        .select(
          "id,file_name,format,status,rows_total,rows_ok,rows_skipped,error,created_at,parsed_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20),
      client.from("meymatrix_enrolments").select("*").eq("user_id", userId),
    ]);
  const profile = profileRes.data as Profile;
  let coachTrainees: Profile[] = [];
  if (profile?.role === "coach") {
    const { data } = await client
      .from("meymatrix_profiles")
      .select("id,display_name,role,coach_id")
      .eq("coach_id", userId);
    coachTrainees = (data ?? []) as Profile[];
  }
  // Coach sees trainees' assessments they wrote; the Skills seat for a
  // coach shows the first trainee's board — load their rows too.
  let sessions = (sessionsRes.data ?? []) as SessionRow[];
  let assessments = (assessmentsRes.data ?? []) as AssessmentRow[];
  if (profile?.role === "coach" && coachTrainees.length) {
    const traineeId = coachTrainees[0].id;
    const [ts, ta] = await Promise.all([
      client
        .from("meymatrix_sessions")
        .select(
          "id,client_session_id,scenario_slug,skill_id,duration_sec,score,heart_rate_avg,heart_rate_max,attempts,source,played_at",
        )
        .eq("user_id", traineeId)
        .order("played_at", { ascending: true })
        .limit(500),
      client
        .from("meymatrix_assessments")
        .select("*")
        .eq("trainee_id", traineeId)
        .order("created_at", { ascending: true }),
    ]);
    sessions = (ts.data ?? []) as SessionRow[];
    assessments = (ta.data ?? []) as AssessmentRow[];
  }
  return {
    profile,
    catalogue,
    sessions,
    assessments,
    imports: (importsRes.data ?? []) as ImportRow[],
    enrolments: (enrolmentsRes.data ?? []) as EnrolmentRow[],
    coachTrainees,
  };
}
