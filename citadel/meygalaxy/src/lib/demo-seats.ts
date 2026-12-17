/**
 * Demo seats — two seeded accounts people can sign in as and act with.
 * Backed by real Supabase Auth users created by scripts/seed-auth.mjs.
 * Shared demo password by design, shown on the login page like
 * MeyVanguard/MeyHeroix/MeyLearn. UUIDs allocated for MeyGalaxy
 * (a9a1…/a9a2…, checked unique on the shared project by
 * scripts/check-seed-uuids.mjs) and linked to meygalaxy_profiles rows
 * by migration 20261217120106.
 */
export const DEMO_PASSWORD = "galaxy-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "researcher",
    label: "Probe Researcher",
    email: "researcher@meygalaxy.demo",
    blurb:
      "Owns the parts catalogue, Seedling-1 designs, the Psyche mission and its simulation ticks.",
  },
  {
    slug: "reviewer",
    label: "Reviewer",
    email: "reviewer@meygalaxy.demo",
    blurb:
      "Read-only over designs and simulations; writes review notes to the research log.",
  },
];
