/**
 * MeyHero landing data — the single source for every number on the page.
 * Deed counts, leaderboard points and streaks render from here only, so
 * copy can never drift from the board (mey-recreate data rule).
 */

export interface Deed {
  id: string;
  name: string;
  handle: string;
  time: string;
  verified: boolean;
  title: string;
  tags: string[];
  hp: number;
  place: string;
  attests: number;
  needed: number;
}

export const FEED_FILTERS = ["All", "Ocean", "Cleanup", "Teach", "Youth", "Food"] as const;

export const DEEDS: Deed[] = [
  { id: "ada-beach", name: "Adaeze O.", handle: "@ada_does_good", time: "2h", verified: true, title: "Picked up 3 bags at Elegushi Beach", tags: ["Ocean", "Cleanup"], hp: 45, place: "Lagos", attests: 12, needed: 10 },
  { id: "tunde-code", name: "Tunde B.", handle: "@tunde_cleans", time: "4h", verified: true, title: "Free coding class for 15 kids", tags: ["Teach", "Youth"], hp: 80, place: "Yaba", attests: 18, needed: 15 },
  { id: "mia-meals", name: "Mia K.", handle: "@mia_feeds", time: "6h", verified: false, title: "Donated 20 meals to shelter", tags: ["Food", "Donate"], hp: 60, place: "Surulere", attests: 8, needed: 10 },
  { id: "leo-mangrove", name: "Leo D.", handle: "@leo_plants", time: "8h", verified: true, title: "Planted 10 mangroves", tags: ["Climate", "Trees"], hp: 50, place: "Lekki", attests: 11, needed: 10 },
  { id: "sara-jamb", name: "Sara A.", handle: "@sara_teaches", time: "1d", verified: false, title: "Tutored math — JAMB prep", tags: ["Teach"], hp: 40, place: "Ikeja", attests: 6, needed: 8 },
  { id: "emeka-pump", name: "Emeka N.", handle: "@emeka_builds", time: "1d", verified: false, title: "Fixed borehole pump", tags: ["Water", "Repair"], hp: 70, place: "Ajegunle", attests: 9, needed: 10 },
  { id: "zara-blood", name: "Zara M.", handle: "@zara_cares", time: "2d", verified: true, title: "Blood donation drive", tags: ["Health"], hp: 100, place: "Victoria Island", attests: 22, needed: 15 },
  { id: "ada-swap", name: "Adaeze O.", handle: "@ada_does_good", time: "2d", verified: false, title: "Clothes swap — 30 items recirculated", tags: ["Reuse"], hp: 35, place: "Lagos", attests: 5, needed: 8 },
  { id: "tunde-park", name: "Tunde B.", handle: "@tunde_cleans", time: "3d", verified: false, title: "Park cleanup — 5km run + pick", tags: ["Fitness", "Cleanup"], hp: 30, place: "Ibadan", attests: 7, needed: 8 },
  { id: "leo-ewaste", name: "Leo D.", handle: "@leo_plants", time: "3d", verified: true, title: "E-waste drop: 12kg", tags: ["Recycle"], hp: 55, place: "Lagos", attests: 10, needed: 10 },
];

export interface HeroRow {
  name: string;
  streakDays: number;
  level: number;
  path: string;
  week: number;
  allTime: number;
  you?: boolean;
}

export const LEADERBOARD: HeroRow[] = [
  { name: "Adaeze O.", streakDays: 12, level: 7, path: "Guardian", week: 207, allTime: 1240 },
  { name: "Tunde B.", streakDays: 21, level: 7, path: "Warden", week: 197, allTime: 1180 },
  { name: "Mia K.", streakDays: 8, level: 5, path: "Spark", week: 160, allTime: 960 },
  { name: "Leo D.", streakDays: 5, level: 5, path: "Warden", week: 148, allTime: 890 },
  { name: "Sara A.", streakDays: 15, level: 6, path: "Sage", week: 141, allTime: 845 },
  { name: "Emeka N.", streakDays: 3, level: 4, path: "Guardian", week: 120, allTime: 720 },
  { name: "Zara M.", streakDays: 9, level: 4, path: "Spark", week: 115, allTime: 690 },
  { name: "You (you)", streakDays: 4, level: 3, path: "Guardian", week: 68, allTime: 410, you: true },
];

export type BoardSpan = "week" | "allTime";

/** "You are #8 — N pts to #7…" derived from the board, never re-typed. */
export function boardNote(span: BoardSpan): string {
  const idx = LEADERBOARD.findIndex((r) => r.you);
  const you = LEADERBOARD[idx];
  const above = LEADERBOARD[idx - 1];
  const gap = above[span] - you[span];
  return `You are #${idx + 1} — ${gap} pts to #${idx}. Protect your ${you.streakDays}-day streak.`;
}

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
    a: "Yes — this vibe-check page is frontend-only. Join the waitlist and we'll ping you when early access opens.",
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
    body: "Photo + witnesses attest. 8/10 attests verifies. Manual claims never rank.",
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

/** Stable queue position from the email (the live page shows a queue №). */
export function queuePosition(email: string): number {
  let h = 0;
  for (let i = 0; i < email.length; i++) h = (h * 31 + email.charCodeAt(i)) >>> 0;
  return 3100 + (h % 900);
}
