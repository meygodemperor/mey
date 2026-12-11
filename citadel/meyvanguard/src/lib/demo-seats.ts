/**
 * Demo seats — three seeded hero accounts people can sign in as and act
 * with (vote, delegate, squad up, advance modules, report faults).
 * Backed by real Supabase Auth users linked to the nomsa-d / sipho-n /
 * ayanda-m hero profiles (scripts/seed-auth.mjs). Shared demo password by
 * design, shown on the login page like MeyLearn/MeyHeroix.
 */
export const DEMO_PASSWORD = "vanguard-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "nomsa-d",
    label: "Nomsa D.",
    email: "nomsa@meyvanguard.demo",
    blurb: "S-rank hero, Bellville — modules 01–02 done, 03 in progress.",
  },
  {
    slug: "sipho-n",
    label: "Sipho N.",
    email: "sipho@meyvanguard.demo",
    blurb: "C-rank recruit, Observatory — module 01 done, voice delegated to Nomsa.",
  },
  {
    slug: "ayanda-m",
    label: "Ayanda M.",
    email: "ayanda@meyvanguard.demo",
    blurb: "A-rank champion, Stellenbosch — ward kitchen lead, votes with weight.",
  },
];
