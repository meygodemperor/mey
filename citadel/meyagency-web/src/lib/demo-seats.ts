/**
 * Demo seats — the agency founder (Mara Voss), co-founder (Juno Park)
 * and founding hero (Kit Ade) can sign in with one tap and act: build
 * worlds/quests, accept + prove quests, attest at quorum, stake and
 * settle from the points ledger. Backed by real Supabase Auth users
 * linked to the mara-v / juno-p / kit-a profiles (scripts/seed-auth.mjs).
 * Shared demo password by design, shown on the login page like
 * MeyHero/MeyVanguard. Points are in-app only — demo seats hold demo
 * points, nothing cashable.
 */
export const DEMO_PASSWORD = "agency-hero-66";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "mara-v",
    label: "Mara Voss — Founder",
    email: "mara@meyagency.demo",
    blurb: "Agency founder. Owns Harborlight City + Emberwood Trail; attests owner-side at quorum.",
  },
  {
    slug: "juno-p",
    label: "Juno Park — Co-founder",
    email: "juno@meyagency.demo",
    blurb: "Co-founder of the Foundry District. The forge quest awaits his participant confirm.",
  },
  {
    slug: "kit-a",
    label: "Kit Ade — Hero",
    email: "kit@meyagency.demo",
    blurb: "Founding hero. Signed to Mara, captain of the Ember Crew, 470 pts after escrow.",
  },
];
