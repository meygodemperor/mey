/**
 * festival — the single source of truth for the MeyAvatar Superhero
 * Festival. Dates, venue, what is on, the timetable and the copy all resolve
 * from here; no page hardcodes a fact.
 */
import type { MeyMapBasemap } from "@meymatrix/ui";
import basemapJson from "../../public/maps/bellville-athletics.json";
import { BELLVILLE_ATHLETICS } from "@meymatrix/ui";

export const FESTIVAL = {
  name: "MeyAvatar Superhero Festival",
  short: "The Superhero Festival",
  tagline: "Play like a hero. Become one.",
  mission: "Play and have fun with super heroes.",
  vision: "Inspire people to become real life super heroes.",
  tz: "Africa/Johannesburg",
  start: "2027-01-30T10:00:00+02:00",
  end: "2027-01-30T18:00:00+02:00",
  doors: "2027-01-30T09:30:00+02:00",
  /** The cadence: last Saturday of every month. */
  recurrence: "Last Saturday, every month",
  venue: BELLVILLE_ATHLETICS,
  url: "https://meyavatar.meyempire.com/festival",
  /** Day pass. Price is TBD until the ticketing platform is live. */
  pass: {
    label: "Day pass",
    price: null as number | null,
    currency: "ZAR",
    includes: "500 MeyAgency credits to start",
    kids: "Kids under 12 free",
    status: "Register interest",
  },
} as const;

/** Verified monthly dates (last Saturday, 2027). December clashes with Christmas. */
export const FESTIVAL_DATES = [
  "2027-01-30",
  "2027-02-27",
  "2027-03-27",
  "2027-04-24",
  "2027-05-29",
  "2027-06-26",
  "2027-07-31",
  "2027-08-28",
  "2027-09-25",
  "2027-10-30",
  "2027-11-27",
  "2027-12-25",
] as const;

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

/** The festival day, split for the tally-board headline: 30 / JAN / 2027. */
export const FESTIVAL_DAY = {
  day: "30",
  month: "JAN",
  year: "2027",
  weekday: "SATURDAY",
  range: "10:00 – 18:00",
  doors: "Doors 09:30",
  sast: "SAST (UTC+2)",
  /** One line, for heroes, cards and page metadata. */
  line: "Sat 30 Jan 2027, 10:00 – 18:00",
};

/** Long label in the venue's own timezone — always the canon, never the host's. */
export function festivalDayLabel(): string {
  return new Intl.DateTimeFormat("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: FESTIVAL.tz,
  }).format(new Date(FESTIVAL.start));
}

/** Compact day/month chips for the monthly run-down. */
export function monthlyChips(): { iso: string; day: string; month: string; weekday: string }[] {
  return FESTIVAL_DATES.map((iso) => {
    const date = new Date(`${iso}T12:00:00+02:00`);
    return {
      iso,
      day: iso.slice(8, 10),
      month: MONTHS[date.getUTCMonth()],
      weekday: DAYS[date.getUTCDay()],
    };
  });
}

/* ------------------------------- what's on ------------------------------- */

export interface Pillar {
  key: string;
  kicker: string;
  title: string;
  body: string;
  detail: string[];
}

export const PILLARS: Pillar[] = [
  {
    key: "market",
    kicker: "01",
    title: "Market",
    body: "Food, comics, capes and collectibles. Cash and card both work.",
    detail: [
      "Food trucks and local kitchens",
      "Comics, prints, props and apparel",
      "Open 10:00 to 18:00",
    ],
  },
  {
    key: "cosplay",
    kicker: "02",
    title: "Cosplay",
    body: "Two competitions on the main stage. Come as a hero people know, or bring one you designed.",
    detail: [
      "Open Cosplay, any character",
      "Build Your Own Hero, original design",
      "Register at the desk from 10:00",
    ],
  },
  {
    key: "games",
    kicker: "03",
    title: "Games",
    body: "A card tournament from 11:00 and board games all day.",
    detail: [
      "Swiss rounds, bring a deck or borrow one",
      "Beginner table with a teacher",
      "Sign up before 10:45",
    ],
  },
  {
    key: "stage",
    kicker: "04",
    title: "Stage",
    body: "Five talks, one guest. From making a hero to being one on a Tuesday.",
    detail: [
      "Creating your own superhero, 11:00",
      "Finding your superpower, 12:00",
      "Special guest, 15:00",
    ],
  },
  {
    key: "agency",
    kicker: "05",
    title: "MeyAgency",
    body: "The day is also a game. Sign a cosplayer, run quests, win credits.",
    detail: [
      "Your ticket carries 500 credits",
      "Prizes paid in USDC on Base",
      "18+ to claim",
    ],
  },
];

/* ---------------------------- cosplay competitions ---------------------------- */

export interface CosplayComp {
  key: string;
  name: string;
  tagline: string;
  body: string;
  criteria: { label: string; weight: number }[];
  registerBy: string;
}

export const COSPLAY_COMPS: CosplayComp[] = [
  {
    key: "open",
    name: "Open Cosplay",
    tagline: "Any character, any universe",
    body: "Craft, accuracy and stage presence, in that order. Pre-made and handmade entries share one round, and the judges are told which is which.",
    criteria: [
      { label: "Craft and construction", weight: 40 },
      { label: "Character accuracy", weight: 30 },
      { label: "Stage presence", weight: 30 },
    ],
    registerBy: "Register by 10:30 on the day. Round one at 13:00.",
  },
  {
    key: "original",
    name: "Build Your Own Hero",
    tagline: "A hero nobody has met yet",
    body: "Design a hero who does not exist, then explain them in ninety seconds. Who they are, what they cost, what they would do on a bad day.",
    criteria: [
      { label: "Originality", weight: 40 },
      { label: "Design and build", weight: 30 },
      { label: "Story and performance", weight: 30 },
    ],
    registerBy: "Register by 12:00. The final is at 16:00.",
  },
];

/* --------------------------------- timetable --------------------------------- */

export interface Slot {
  time: string;
  title: string;
  where: string;
  note?: string;
  tag?: "cosplay" | "talk" | "game" | "ceremony";
}

export const TIMETABLE: Slot[] = [
  { time: "10:00", title: "Gates open", where: "Everywhere", tag: "ceremony" },
  { time: "10:30", title: "Opening and how the game works", where: "Stage", tag: "talk" },
  { time: "11:00", title: "Creating your own superhero", where: "Stage", tag: "talk" },
  { time: "12:00", title: "Finding your superpower", where: "Stage", tag: "talk" },
  { time: "13:00", title: "Open Cosplay, round one", where: "Stage", tag: "cosplay" },
  { time: "14:00", title: "Real-life heroes, a panel", where: "Stage", tag: "talk" },
  { time: "15:00", title: "Superhero media, special guest", where: "Stage", note: "Name to be announced", tag: "talk" },
  { time: "16:00", title: "Build Your Own Hero, final", where: "Stage", tag: "cosplay" },
  { time: "17:00", title: "Prizes", where: "Stage", tag: "game" },
  { time: "17:45", title: "See you next month", where: "Stage", tag: "ceremony" },
];

/* ---------------------------------- games ---------------------------------- */

export const TABLETOP = {
  headline: "Cards from 11:00. Boards all day.",
  body: "The tournament runs swiss rounds. Side tables stay open all day and there is a teacher at every one.",
  formats: [
    { name: "Card tournament", detail: "Swiss rounds from 11:00. Bring a legal deck or borrow one." },
    { name: "Board games", detail: "All day, no entry. Teacher at every table." },
    { name: "Side quests", detail: "Win a table, earn MeyAgency credits." },
  ],
  entry: "Tournament entry is included in the ticket. Sign up at the games desk before 10:45.",
};

/* ---------------------------------- future ---------------------------------- */

export const IN_THE_WORKS = [
  {
    name: "Merch",
    detail: "The MeyGateway shop, on site. Capes, tees and the things you actually want.",
    status: "Coming later",
  },
  {
    name: "18+ bar",
    detail: "Cordoned and ticketed, liquor and cannabis. No public consumption.",
    status: "Coming later",
  },
  {
    name: "Arcade",
    detail: "Video games, tournaments and a high-score wall that means something.",
    status: "Coming later",
  },
  {
    name: "Special guests",
    detail: "The people who made the heroes you grew up on. Names soon.",
    status: "To be announced",
  },
];

/* ---------------------------------- practical ---------------------------------- */

export const PRACTICAL = [
  {
    title: "Getting there",
    items: [
      "Bellville Athletics Stadium, Carl Cronje Drive, Bellville 7530",
      "Parking on the surrounding lots. Arrive before 11:00",
      "Train to Bellville, then a short rideshare",
    ],
  },
  {
    title: "Props",
    items: [
      "No metal blades, no working firearms, nothing that fires",
      "Long props are tagged at the gate",
      "Bag check at both gates",
    ],
  },
  {
    title: "The 18+ bar",
    items: [
      "ID required, no exceptions",
      "Cordoned from the grounds, re-entry with your wristband",
      "Coming later, not at the first event",
    ],
  },
  {
    title: "Access",
    items: [
      "Step-free route to the stage, the games room and the accessible WC",
      "Quiet room next to the info desk, open all day",
      "January in Bellville is hot and windy. Bring shade, water, sunscreen",
    ],
  },
];

/* ------------------------------------- faq ------------------------------------- */

export const FAQ = [
  {
    q: "Is it free?",
    a: "No. A day pass is paid, and it includes 500 MeyAgency credits. Kids under 12 come in free with an adult.",
  },
  {
    q: "How much is a ticket?",
    a: "Not announced yet. The price and the ticketing platform go live together. Register interest and you get that mail first.",
  },
  {
    q: "Can I sell my own work?",
    a: "Yes. That is what the market is for. Write to us and tell us what you make.",
  },
  {
    q: "Can I bring a prop weapon?",
    a: "If it cannot be used as one. No metal blades, no working firearms, nothing that fires. Everything gets tagged at the gate.",
  },
  {
    q: "Can I leave and come back?",
    a: "Yes, until 18:00. You get a wristband at the gate, then walk straight through.",
  },
  {
    q: "Is it really every month?",
    a: "Last Saturday of the month, starting 30 January 2027. December lands on Christmas Day, so we will move that one and say so well in advance.",
  },
  {
    q: "How do I enter the cosplay competitions?",
    a: "Register on the day at the cosplay desk. 10:30 for Open Cosplay, 12:00 for Build Your Own Hero.",
  },
];

/* ------------------------------------ map ------------------------------------ */

/**
 * Basemap generated by `node scripts/gen-map.mjs` (Overpass → clipped local
 * metres). Committed on purpose: the runtime never calls a tile server.
 */
export const BASEMAP = basemapJson as unknown as MeyMapBasemap;

/** Google Maps deep link for the "open in maps" button. */
export const MAPS_URL = FESTIVAL.venue.mapsUrl ?? "https://www.openstreetmap.org/way/794356162";
