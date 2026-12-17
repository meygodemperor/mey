/**
 * Demo seats — the seeded guest and keeper, one-tap login on /login.
 * Backed by real Supabase Auth users created by scripts/seed-auth.mjs
 * and linked to the seeded profiles (nala-g / siya-k). Shared demo
 * password by design, shown on the login page.
 */
export const DEMO_PASSWORD = "citadel-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "nala-g",
    label: "Nala — guest",
    email: "nala@meycitadel.demo",
    blurb: "A guest mid-Stillpoint: bookings, practice progress and a journal.",
  },
  {
    slug: "siya-k",
    label: "Siya — keeper",
    email: "siya@meycitadel.demo",
    blurb: "The house keeper: board, rota, dispatch and the house ledger.",
  },
];
