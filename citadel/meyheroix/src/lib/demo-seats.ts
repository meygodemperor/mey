/**
 * Demo seats — two seeded hero accounts people can sign in as and act with.
 * Backed by real Supabase Auth users linked to the mara-vales / priya-nair
 * profiles (migration 20261211120110). Shared demo password by design.
 */
export const DEMO_PASSWORD = "heroix-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "mara-vales",
    label: "Mara Vales",
    email: "mara@meyheroix.demo",
    blurb: "Coastal Guardian, challenge complete — the dawn-sweep hero.",
  },
  {
    slug: "priya-nair",
    label: "Priya Nair",
    email: "priya@meyheroix.demo",
    blurb: "Mid-challenge on The Coastal Guardian — objectives 1–2 banked.",
  },
];
