/**
 * Demo seats — two seeded lab accounts people can sign in as and act
 * with: a researcher and a reviewer. Backed by real Supabase Auth users
 * created by scripts/seed-auth.mjs (fixed UUIDs, 9191 prefix allocated
 * for MeySingularity on the shared project). Shared demo password by
 * design, shown on the login page like MeyVanguard/MeyHeroix/MeyLearn.
 * Keep slug/email in sync with scripts/seed-auth.mjs.
 */
export const DEMO_PASSWORD = "singularity-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "researcher-rin",
    label: "Rin — Researcher",
    email: "rin@meysingularity.demo",
    blurb: "Runs experiments, records journal turns, scores eval rounds.",
  },
  {
    slug: "reviewer-val",
    label: "Val — Reviewer",
    email: "val@meysingularity.demo",
    blurb: "Reviews charter revisions and independently scores rounds.",
  },
];
