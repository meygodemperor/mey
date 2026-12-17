/**
 * Demo seats — the two founding factory accounts people can sign in
 * as and act with: Mina Hart the forgemaster (runs the status machine,
 * receives stock) and Juno Vale the hero (commissions orders, runs the
 * loadout planner). Backed by real Supabase Auth users linked to the
 * mina-hart / juno-vale profiles (scripts/seed-auth.mjs). Shared demo
 * password by design, shown on the login page like MeyHero/MeyVanguard.
 */
export const DEMO_PASSWORD = "foundry-forge-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "mina-hart",
    label: "Mina Hart — Forgemaster",
    email: "mina@meyfoundry.demo",
    blurb: "Runs the floor: reserves materials, fires the forge, signs quality checks and deliveries.",
  },
  {
    slug: "juno-vale",
    label: "Juno Vale — Hero",
    email: "juno@meyfoundry.demo",
    blurb: "Patrol hero: commissions fabrication orders and plans loadouts for the night shift.",
  },
];
