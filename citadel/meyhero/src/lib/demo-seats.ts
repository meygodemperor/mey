/**
 * Demo seats — two founding-hero accounts people can sign in as and act
 * with (log deeds, attest neighbours' deeds, run campaign acceptances,
 * join squads). Backed by real Supabase Auth users linked to the
 * adaeze-o / tunde-b profiles (scripts/seed-auth.mjs). Shared demo
 * password by design, shown on the login page like MeyHeroix/MeyVanguard.
 */
export const DEMO_PASSWORD = "meyhero-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "adaeze-o",
    label: "Adaeze O.",
    email: "adaeze@meyhero.demo",
    blurb: "Guardian of the shoreline — #1 on the founding board, beach deed verified.",
  },
  {
    slug: "tunde-b",
    label: "Tunde B.",
    email: "tunde@meyhero.demo",
    blurb: "Warden who codes with kids — 21-day streak, park deed one attest from quorum.",
  },
];
