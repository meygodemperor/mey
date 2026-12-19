/**
 * Demo seats — two seeded accounts people can sign in as and act with.
 * Backed by real Supabase Auth users created by scripts/seed-auth.mjs.
 * Shared demo password by design, shown on the login page like
 * MeyVanguard/MeyHeroix/MeyLearn. UUIDs are this app's allocated pair
 * on the shared project (decade01/decade02) — the profiles seeded in
 * supabase/migrations/20261218090009_meymatrix_seed_people.sql carry
 * the same ids. Keep slug/email in sync with scripts/seed-auth.mjs.
 */
export const DEMO_PASSWORD = "meymatrix-demo-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "trainee",
    label: "Ada Voss — trainee",
    email: "trainee@meymatrix.demo",
    blurb:
      "Two weeks into First Light: 14 seeded sessions, an enrolled starter programme, and a coach assessment waiting on the Skills seat.",
  },
  {
    slug: "coach",
    label: "Coach Merritt — coach",
    email: "coach@meymatrix.demo",
    blurb:
      "Ada's coach. The coach seat reads Ada's profile and can assess her skills from the Assessments shelf.",
  },
];
