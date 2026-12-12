/**
 * Demo seat — one seeded account that owns the Starter Chart workspace
 * (migration 20261212230006, is_starter = true). Sign in as the Keeper
 * to see every seat populated; rename or delete the starter workspace
 * from the dashboard — it is the demo seat's own chart, not global
 * content. Backed by a real Supabase Auth user created by
 * scripts/seed-auth.mjs with the fixed UUID the starter membership
 * carries. Shared demo password by design, shown on the login page.
 */
export const DEMO_PASSWORD = "multiverse-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "keeper",
    label: "The Keeper (demo)",
    email: "keeper@meymultiverse.demo",
    blurb: "Owns the Starter Chart — heroes, powers, calendar and issue, ready to explore.",
  },
];
