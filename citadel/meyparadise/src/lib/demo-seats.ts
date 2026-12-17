/**
 * Demo seats — the seeded demo home's two seats: the home owner and a
 * household member. Backed by real Supabase Auth users created by
 * scripts/seed-auth.mjs (fixed UUIDs a1a1…/b2b2…, linked from the
 * meyparadise_profiles seed rows). Shared demo password by design,
 * shown on the login page like the other Mey seat apps.
 */
export const DEMO_PASSWORD = "paradise-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "owner",
    label: "Home Owner",
    email: "owner@meyparadise.demo",
    blurb: "Owns Paradise Citadel, the seeded demo home — rooms, devices, routines, meter and ledger.",
  },
  {
    slug: "member",
    label: "Household Member",
    email: "member@meyparadise.demo",
    blurb: "Shares the same demo home: logs readings, ticks routine tasks, records the evening round.",
  },
];
