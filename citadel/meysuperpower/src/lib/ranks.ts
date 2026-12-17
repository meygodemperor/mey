/**
 * Rank ladder — client-safe mirror of the SQL derivation in
 * meysuperpower_user_summary. Rank is derived from completions
 * (lessons done, courses done), never stored or hand-awarded.
 */

export interface RankTier {
  label: string;
  minLessons: number;
  minCourses: number;
  blurb: string;
}

export const RANK_LADDER: RankTier[] = [
  { label: "Applicant", minLessons: 0, minCourses: 0, blurb: "The strength is there. It has not been trained yet." },
  { label: "Cadet", minLessons: 1, minCourses: 0, blurb: "First lesson banked. The practice has begun." },
  { label: "Trainee", minLessons: 3, minCourses: 0, blurb: "Three lessons in — showing up is now a habit forming." },
  { label: "Practitioner", minLessons: 5, minCourses: 0, blurb: "Five lessons complete. Skill is becoming deployable." },
  { label: "Adept", minLessons: 7, minCourses: 0, blurb: "Seven lessons complete. The craft holds under pressure." },
  { label: "Hero", minLessons: 8, minCourses: 1, blurb: "A full course finished and certified. Recognised, in public." },
];

export function rankTierFor(lessonsDone: number, coursesDone: number): RankTier {
  let tier = RANK_LADDER[0];
  for (const t of RANK_LADDER) {
    if (lessonsDone >= t.minLessons && coursesDone >= t.minCourses) tier = t;
  }
  return tier;
}

export function nextRankTier(lessonsDone: number, coursesDone: number): RankTier | null {
  const idx = RANK_LADDER.indexOf(rankTierFor(lessonsDone, coursesDone));
  return RANK_LADDER[idx + 1] ?? null;
}
