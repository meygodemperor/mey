/**
 * Demo seats — two seeded accounts people can sign in as and act with.
 * Backed by real Supabase Auth users created by scripts/seed-auth.mjs.
 * Shared demo password by design, shown on the login page like
 * MeyVanguard/MeyHeroix/MeyLearn. Replace the placeholder people below
 * with this app's seeded profiles — keep slug/email in sync with
 * scripts/seed-auth.mjs (same ids, same emails).
 */
export const DEMO_PASSWORD = "superpower-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "student",
    label: "Sam Student",
    email: "student@meysuperpower.demo",
    blurb: "Student seat — enrolled, Lesson 2 complete, drills due. Rank: Cadet.",
  },
  {
    slug: "instructor",
    label: "Iris Instructor",
    email: "instructor@meysuperpower.demo",
    blurb: "Instructor seat — authors the catalogue, mentors the Founding Cohort.",
  },
];
