/**
 * MeyHero landing COPY constants only (manifesto, steps, paths, FAQ).
 * Every number on the page — deed counts, board points, streaks — now
 * derives live from the meyhero_* tables (seeded from the founding board
 * in migrations 06–09). Nothing numeric is typed twice here.
 */

export interface PathPick {
  glyph: string;
  name: string;
  blurb: string;
  boost: string;
}

export const PATHS: PathPick[] = [
  { glyph: "🛡️", name: "Guardian", blurb: "Protect people and places. Cleanups, repairs, patrols.", boost: "+10% on Cleanup deeds" },
  { glyph: "📚", name: "Sage", blurb: "Teach and mentor. Classes, tutoring, guides.", boost: "+10% on Teach deeds" },
  { glyph: "🔥", name: "Spark", blurb: "Feed, heal, uplift. Meals, drives, care.", boost: "+10% on Food & Health" },
  { glyph: "🌳", name: "Warden", blurb: "Defend nature. Trees, oceans, recycling.", boost: "+10% on Climate deeds" },
];

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "Is this another follower contest?",
    a: "No. Follows don't set popularity here. Hero Points come only from verified real-life deeds — attested by witnesses, never bought.",
  },
  {
    q: "How do Hero Points work?",
    a: "Do a deed → prove it (photo + witnesses) → earn points. 1 verified deed extends your streak. Points are soulbound: non-transferable, can't be farmed or sold.",
  },
  {
    q: "What counts as a deed?",
    a: "Anything that mattered: cleanups, mentoring, donations, repairs, blood drives. If it helped someone or someplace, it counts.",
  },
  {
    q: "Is it free?",
    a: "Yes. Apply on the Campaigns seat or join the waitlist — acceptance creates your hero profile, and points cost nothing but proof.",
  },
  {
    q: "When does it launch?",
    a: "Early access fall 2026. Waitlist members get first paths and founding badges.",
  },
];

export const MANIFESTO = [
  {
    icon: "shield" as const,
    title: "Deeds, Not Follows.",
    body: "Followers can be bought. Courage can't. We rank what you do.",
  },
  {
    icon: "sparkles" as const,
    title: "The Eye Sees All Good.",
    body: "Helped a neighbor, ran a cleanup, mentored a kid. If it mattered, it counts.",
  },
  {
    icon: "users" as const,
    title: "Every Champion Has a Path.",
    body: "No capes required. Pick your archetype, earn points, rise.",
  },
] as const;

export const STEPS = [
  {
    n: "01",
    title: "Do",
    body: "Do a real deed — cleanup, tutoring, donation, repair. 1 deed a day extends your streak.",
  },
  {
    n: "02",
    title: "Prove",
    body: "Photo + witnesses attest. At quorum the deed verifies and points mint. Manual claims never rank.",
  },
  {
    n: "03",
    title: "Rise",
    body: "Earn soulbound Hero Points. Non-transferable — can't be bought, farmed, or sold.",
  },
] as const;

export const COMPARE: ReadonlyArray<readonly [string, string]> = [
  ["Chase views", "Create value"],
  ["Ranked by algorithm", "Ranked by deeds"],
  ["Famous for a day", "Remembered for good"],
  ["Need filters", "Need courage"],
] as const;

export const HERO_CHIPS = ["+50 cleanup", "+100 mentor", "+45 ocean"] as const;
