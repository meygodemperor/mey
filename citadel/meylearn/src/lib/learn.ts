/**
 * MeyLearn domain derivations — client-safe pure functions.
 * Mastery, XP and reviews themselves are computed server-side in SQL;
 * these helpers only shape already-fetched rows for display: skill
 * unlock states from the prerequisite graph, and the level ladder that
 * mirrors meylearn_user_summary.
 */

export const MASTERY_BAR = 0.8;

/** XP thresholds for levels 2..8 — mirrors meylearn_user_summary. */
export const LEVEL_THRESHOLDS = [99, 222, 333, 555, 777, 999, 1500] as const;

export function levelForXp(xp: number): number {
  let level = 1;
  for (const t of LEVEL_THRESHOLDS) if (xp >= t) level += 1;
  return level;
}

export function nextLevelAt(xp: number): number | null {
  for (const t of LEVEL_THRESHOLDS) if (xp < t) return t;
  return null;
}

export interface SkillRow {
  id: string;
  unit_id: string;
  course_id: string;
  title: string;
  blurb: string;
  sort: number;
}

export type SkillStateName = "mastered" | "learning" | "available" | "locked";

export interface SkillState {
  skill: SkillRow;
  score: number;
  state: SkillStateName;
  prereqs: string[];
  missingPrereqs: string[];
  dueAt: string | null;
}

/**
 * A skill unlocks only when every prerequisite is mastered (>= 0.8).
 * Missing prerequisite ids are returned so the map can name the blocker.
 */
export function computeSkillStates(
  skills: SkillRow[],
  prereqPairs: { skill_id: string; prereq_skill_id: string }[],
  mastery: Map<string, number>,
  reviews: Map<string, string | null>,
): SkillState[] {
  const prereqsOf = new Map<string, string[]>();
  for (const p of prereqPairs) {
    const list = prereqsOf.get(p.skill_id) ?? [];
    list.push(p.prereq_skill_id);
    prereqsOf.set(p.skill_id, list);
  }
  const mastered = (id: string) => (mastery.get(id) ?? 0) >= MASTERY_BAR;
  return skills.map((skill) => {
    const prereqs = prereqsOf.get(skill.id) ?? [];
    const missingPrereqs = prereqs.filter((id) => !mastered(id));
    const score = mastery.get(skill.id) ?? 0;
    const state: SkillStateName =
      score >= MASTERY_BAR ? "mastered" : missingPrereqs.length > 0 ? "locked" : score > 0 ? "learning" : "available";
    return { skill, score, state, prereqs, missingPrereqs, dueAt: reviews.get(skill.id) ?? null };
  });
}

export const BADGE_LABELS: Record<string, { label: string; blurb: string }> = {
  "first-steps": { label: "First steps", blurb: "Answer a first exercise." },
  "fraction-master": { label: "Fraction master", blurb: "Master what a fraction means." },
  "century-99": { label: "Century · 99 XP", blurb: "Bank 99 XP from the ledger." },
  "steady-11": { label: "Steady · 11 attempts", blurb: "Make eleven attempts." },
  "course-finisher": { label: "Course finisher", blurb: "Finish a course at mastery and mint a certificate." },
};

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
