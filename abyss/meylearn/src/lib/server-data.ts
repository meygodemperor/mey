/**
 * Server-side reads for Server Components — session client, RLS applies.
 * Mutations never happen here; they go through /api route handlers.
 */
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { computeSkillStates, type SkillRow, type SkillState } from "./learn";

export interface Profile {
  id: string;
  display_name: string;
  role: "learner" | "mentor";
  cohort_id: string | null;
  mentor_id: string | null;
}

export async function requireSeat(): Promise<{ client: SupabaseClient; user: User; profile: Profile }> {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) redirect("/login?next=/");
  const { data: profile } = await client
    .from("meylearn_profiles")
    .select("id,display_name,role,cohort_id,mentor_id")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profile) redirect("/login?next=/");
  return { client, user: data.user, profile: profile as Profile };
}

export interface Curriculum {
  subjects: { id: string; title: string; blurb: string; sort: number }[];
  courses: { id: string; subject_id: string; title: string; blurb: string; sort: number }[];
  units: { id: string; course_id: string; title: string; sort: number }[];
  skills: SkillRow[];
  prereqs: { skill_id: string; prereq_skill_id: string }[];
  lessons: { id: string; unit_id: string; skill_id: string; title: string; summary: string; sort: number }[];
}

export async function loadCurriculum(client: SupabaseClient): Promise<Curriculum> {
  const [subjects, courses, units, skills, prereqs, lessons] = await Promise.all([
    client.from("meylearn_subjects").select("*").order("sort"),
    client.from("meylearn_courses").select("*").order("sort"),
    client.from("meylearn_units").select("*").order("sort"),
    client.from("meylearn_skills").select("*").order("sort"),
    client.from("meylearn_skill_prereqs").select("*"),
    client.from("meylearn_lessons").select("*").order("sort"),
  ]);
  return {
    subjects: subjects.data ?? [],
    courses: courses.data ?? [],
    units: units.data ?? [],
    skills: (skills.data ?? []) as SkillRow[],
    prereqs: prereqs.data ?? [],
    lessons: lessons.data ?? [],
  };
}

export interface LearnerStates {
  states: SkillState[];
  mastery: Map<string, number>;
  dueReviews: { skill_id: string; due_at: string; ease: number; interval_days: number; repetitions: number }[];
  xp: number;
  level: number;
  badges: { badge: string; earned: boolean }[];
}

export async function loadLearnerStates(client: SupabaseClient, userId: string): Promise<LearnerStates> {
  const curriculum = await loadCurriculum(client);
  const [masteryRes, reviewsRes, summaryRes, badgesRes] = await Promise.all([
    client.from("meylearn_mastery").select("skill_id,score").eq("user_id", userId),
    client.from("meylearn_reviews").select("skill_id,due_at,ease,interval_days,repetitions").eq("user_id", userId),
    client.from("meylearn_user_summary").select("xp,level").eq("user_id", userId).maybeSingle(),
    client.from("meylearn_badges").select("badge,earned").eq("user_id", userId),
  ]);
  const mastery = new Map<string, number>();
  for (const m of masteryRes.data ?? []) mastery.set(m.skill_id as string, Number(m.score));
  const reviewMap = new Map<string, string | null>();
  const dueReviews: LearnerStates["dueReviews"] = [];
  const now = Date.now();
  for (const r of reviewsRes.data ?? []) {
    reviewMap.set(r.skill_id as string, (r.due_at as string) ?? null);
    if (r.due_at && new Date(r.due_at as string).getTime() <= now) {
      dueReviews.push({
        skill_id: r.skill_id as string,
        due_at: r.due_at as string,
        ease: Number(r.ease),
        interval_days: Number(r.interval_days),
        repetitions: Number(r.repetitions),
      });
    }
  }
  dueReviews.sort((a, b) => a.due_at.localeCompare(b.due_at));
  return {
    states: computeSkillStates(curriculum.skills, curriculum.prereqs, mastery, reviewMap),
    mastery,
    dueReviews,
    xp: Number(summaryRes.data?.xp ?? 0),
    level: Number(summaryRes.data?.level ?? 1),
    badges: badgesRes.data ?? [],
  };
}

export function skillTitle(curriculum: Curriculum, skillId: string): string {
  return curriculum.skills.find((s) => s.id === skillId)?.title ?? skillId;
}
