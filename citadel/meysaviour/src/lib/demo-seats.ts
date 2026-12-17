/**
 * Demo seats — two seeded accounts people can sign in as and act with.
 * Backed by real Supabase Auth users created by scripts/seed-auth.mjs
 * (ids d15ad15a… coordinator / d15bd15b… responder, matching the seeded
 * profiles). Shared demo password by design, shown on the login page.
 */
export const DEMO_PASSWORD = "saviour-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "coordinator",
    label: "Coordinator — Naledi K.",
    email: "coordinator@meysaviour.demo",
    blurb: "Triages incidents, accepts GDACS candidates, records donations and funding.",
  },
  {
    slug: "responder",
    label: "Responder — Sipho M.",
    email: "responder@meysaviour.demo",
    blurb: "Leads Shelter and Water; sets team availability and logs field spend.",
  },
];
