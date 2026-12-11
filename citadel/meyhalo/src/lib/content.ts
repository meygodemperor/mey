/**
 * Fictional club content — front-end only. Every person, place, amount and
 * timestamp below is invented for MeyHalo; the Sable Coast does not exist
 * (which is just as well for its shipping).
 */

export type StationStatus = "lit" | "dim" | "dark";

export interface Station {
  id: string;
  name: string;
  place: string;
  keeper: string;
  status: StationStatus;
  lamp: string;
  signal: string;
  chartRef: string;
  note: string;
  /** Position along the fictional coast strip, 0 (north) – 100 (south). */
  along: number;
}

export const STATIONS: Station[] = [
  {
    id: "vennel-head",
    name: "North Vennel Light",
    place: "Vennel Head, north end of the coast road",
    keeper: "Maren Okafor",
    status: "lit",
    lamp: "Twin-wick oil lamp, polished weekly",
    signal: "Two long flashes, nine seconds apart",
    chartRef: "S-7 · mark 01",
    note: "The oldest lamp on the coast and still the keenest. Maren keeps a spare wick trimmed in a tin by the door, just in case.",
    along: 4,
  },
  {
    id: "gullhaven",
    name: "Gullhaven Lookout",
    place: "Harbour arm above Gullhaven village",
    keeper: "Tomas Rill",
    status: "lit",
    lamp: "Harbour paraffin lamp, storm shutter fitted",
    signal: "One short flash, repeated every four seconds",
    chartRef: "S-7 · mark 04",
    note: "Tomas logs every gull strike on the lamp glass. The harbourmaster pretends not to read the log. He reads the log.",
    along: 20,
  },
  {
    id: "kellan-rocks",
    name: "Kellan Rocks Beacon",
    place: "Skerry breakwater off Kellan Rocks",
    keeper: "Priya Voss",
    status: "lit",
    lamp: "Beacon mantle, gauze renewed this month",
    signal: "Three short flashes, then a pause",
    chartRef: "S-7 · mark 06",
    note: "Priya rows out at dusk whatever the swell. The fog bell fund is hers — see Campaigns.",
    along: 36,
  },
  {
    id: "lowlight-point",
    name: "Lowlight Point",
    place: "Low point at the bend of Sable Bay",
    keeper: "Adaeze Nwosu",
    status: "dim",
    lamp: "Mantle due — burning low until relief arrives",
    signal: "One long flash, then dark for twelve seconds",
    chartRef: "S-7 · mark 09",
    note: "Adaeze trims the wick nightly and writes the flame height in the log like a tide gauge. New mantle is on the winter stores list.",
    along: 52,
  },
  {
    id: "harrowmere",
    name: "Harrowmere Signal Tower",
    place: "Cliff tower above Harrowmere harbour",
    keeper: "June Castellan",
    status: "lit",
    lamp: "Tower oil lamp, clockwork rotating shutter",
    signal: "Rotating beam, one sweep every twenty seconds",
    chartRef: "S-7 · mark 11",
    note: "June runs the tower and the relief-kit store below it. When the storm bell rings, her ground floor becomes the village pantry.",
    along: 66,
  },
  {
    id: "sable-steps",
    name: "Sable Steps Station",
    place: "Stone steps down the south cliff, Sable Bay",
    keeper: "Finn Aldercroft",
    status: "dark",
    lamp: "Unlit — relight crew and parts funded, roster pending",
    signal: "None until relit (Council proposal 01)",
    chartRef: "S-7 · mark 14",
    note: "The lamp went dark in the October gale and the steps have been unlit since. Finn still climbs at dusk to check the glass. The relight is the club's big winter job.",
    along: 82,
  },
  {
    id: "anselm-head",
    name: "Anselm Head Light",
    place: "South headland past the last farm track",
    keeper: "Rosa Ibarra",
    status: "lit",
    lamp: "Headland oil lamp, twin reflectors",
    signal: "Two short flashes, five seconds apart",
    chartRef: "S-7 · mark 17",
    note: "Rosa paints the station door signal-amber every spring and signs the year in the paint. This is the eleventh coat.",
    along: 96,
  },
];

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  station: string;
  seasonWatches: number;
  drillsDone: number;
  drillsTotal: number;
  since: string;
  note: string;
}

export const CREW: CrewMember[] = [
  { id: "okafor", name: "Maren Okafor", role: "Keeper of the Watch", station: "North Vennel Light", seasonWatches: 41, drillsDone: 6, drillsTotal: 6, since: "Season 3", note: "Sets the roster, trims the first wick of the season, and still walks the Steps at dusk to check Finn's glass." },
  { id: "rill", name: "Tomas Rill", role: "Harbour Keeper", station: "Gullhaven Lookout", seasonWatches: 38, drillsDone: 6, drillsTotal: 6, since: "Season 4", note: "Reads weather the way other people read the harbour noticeboard. His gull log is club folklore." },
  { id: "voss", name: "Priya Voss", role: "Lampwright", station: "Kellan Rocks Beacon", seasonWatches: 35, drillsDone: 6, drillsTotal: 6, since: "Season 5", note: "Rows, trims, and rebuilds. If a mantle can be saved, Priya saves it; if it cannot, she says so early." },
  { id: "nwosu", name: "Adaeze Nwosu", role: "Keeper", station: "Lowlight Point", seasonWatches: 33, drillsDone: 5, drillsTotal: 6, since: "Season 6", note: "Logs flame height like a tide gauge and keeps the relief kettle on through every dim week." },
  { id: "castellan", name: "June Castellan", role: "Tower Keeper · Relief Store", station: "Harrowmere Signal Tower", seasonWatches: 39, drillsDone: 6, drillsTotal: 6, since: "Season 2", note: "Runs the relief kits below the tower. First name on every storm rota, last name anyone argues with." },
  { id: "aldercroft", name: "Finn Aldercroft", role: "Keeper (relight crew)", station: "Sable Steps Station", seasonWatches: 22, drillsDone: 4, drillsTotal: 6, since: "Season 7", note: "Keeps the Steps honest while the lamp is dark. Leads the relight party once the Council vote lands." },
  { id: "ibarra", name: "Rosa Ibarra", role: "Keeper", station: "Anselm Head Light", seasonWatches: 36, drillsDone: 6, drillsTotal: 6, since: "Season 3", note: "Paints the door amber every spring. The eleventh coat this year, and the neatest handwriting in the log." },
  { id: "petrov", name: "Ilya Petrov", role: "Signal Runner", station: "Gullhaven Lookout", seasonWatches: 28, drillsDone: 5, drillsTotal: 6, since: "Season 6", note: "Carries signal flags between Gullhaven and Kellan Rocks faster than the harbour telephone." },
  { id: "haddad", name: "Sana Haddad", role: "Signal Runner", station: "Harrowmere Signal Tower", seasonWatches: 27, drillsDone: 6, drillsTotal: 6, since: "Season 7", note: "Semaphore relay champion two seasons running; now teaches the junior watch their letters." },
  { id: "lindqvist", name: "Marta Lindqvist", role: "Drill Marshal", station: "North Vennel Light", seasonWatches: 24, drillsDone: 6, drillsTotal: 6, since: "Season 4", note: "Writes every drill card, times every carry, and keeps the minute book like it owes her money." },
  { id: "duarte", name: "Cleo Duarte", role: "Relief Hand", station: "Harrowmere Signal Tower", seasonWatches: 19, drillsDone: 4, drillsTotal: 6, since: "Season 8", note: "Storm-kit packer and the person who remembers where the spare blankets went. Nobody else does." },
  { id: "osei", name: "Kwame Osei", role: "Relief Hand", station: "Kellan Rocks Beacon", seasonWatches: 18, drillsDone: 4, drillsTotal: 6, since: "Season 8", note: "Rows relief stores to the skerry and back. Laughs in Priya's boat; the boat forgives him." },
  { id: "marsh", name: "Bram Marsh", role: "Lampwright's Mate", station: "Lowlight Point", seasonWatches: 16, drillsDone: 2, drillsTotal: 6, since: "Season 9", note: "Learning wicks under Adaeze. His first solo trim held a whole week — she wrote it down twice." },
  { id: "thane", name: "Wren Thane", role: "Council Chair · Watch Scribe", station: "Harrowmere Signal Tower", seasonWatches: 21, drillsDone: 5, drillsTotal: 6, since: "Season 5", note: "Chairs the Sky Council and writes the watch log in a hand so clear the harbourmaster frames it." },
];

export interface DrillSession {
  id: string;
  name: string;
  station: string;
  marshal: string;
  when: string;
  duration: string;
  spots: number;
  blurb: string;
}

export const DRILL_SESSIONS: DrillSession[] = [
  { id: "wick-care", name: "Lamp Trimming & Wick Care", station: "North Vennel Light", marshal: "Marta Lindqvist", when: "Sat 14 Dec · 09:00", duration: "2 hours", spots: 4, blurb: "Trim, seat, and prove a wick until the flame stands straight and quiet. Bring your own trimming knife; spares in the kit box." },
  { id: "fog-codes", name: "Fog Horn & Bell Codes", station: "Kellan Rocks Beacon", marshal: "Priya Voss", when: "Sun 15 Dec · 07:30", duration: "90 minutes", spots: 3, blurb: "Sounding arcs, bell patterns, and answering a station that can hear you but cannot see you. Ear defenders provided, pride optional." },
  { id: "semaphore", name: "Flag Semaphore Relay", station: "Harrowmere Signal Tower", marshal: "Sana Haddad", when: "Sat 21 Dec · 10:00", duration: "2 hours", spots: 6, blurb: "Letters at distance, in wind, uphill. The relay runs Gullhaven to Harrowmere; runners change every third letter." },
  { id: "storm-carry", name: "Storm Relief Carry", station: "Harrowmere Signal Tower", marshal: "June Castellan", when: "Sat 28 Dec · 08:00", duration: "Half day", spots: 2, blurb: "Kits, blankets, and oil up the cliff path in teams of four. Timed, marshalled, and ended with soup. Boots with tread, please." },
  { id: "bearings", name: "Night Navigation by Bearings", station: "Anselm Head Light", marshal: "Tomas Rill", when: "Fri 03 Jan · 20:30", duration: "2 hours", spots: 5, blurb: "Walk the headland by lamp bearings and compass only. Rosa hides the spare lantern somewhere unhelpful." },
  { id: "oil-safe", name: "Oil Store & Fire Bucket Drill", station: "Lowlight Point", marshal: "Adaeze Nwosu", when: "Sat 11 Jan · 09:30", duration: "90 minutes", spots: 4, blurb: "Every keeper's least favourite drill and the one that matters most. Buckets, sand, and the correct calm voice." },
];

/** Syllabus stages shown on the Drills page. */
export const DRILL_SYLLABUS = [
  { stage: "Stage 1 · Lamp Hand", title: "Tend a flame", body: "Trimming, seating, and proving wicks; mantle care; keeping the log flame-true from dusk to relief." },
  { stage: "Stage 2 · Signal Hand", title: "Be heard in fog", body: "Horn arcs and bell codes, flag semaphore at distance, and the answering patterns every station must know cold." },
  { stage: "Stage 3 · Relief Hand", title: "Carry the coast through weather", body: "Storm carries, kit packing, oil-store discipline, and the bucket drill — the work that makes the watch matter." },
  { stage: "Stage 4 · Keeper", title: "Hold the roster", body: "Bearings walk, relief rosters, junior pairing, and signing the night book. Four stages, about four seasons." },
];

/** Completions matrix: drill ids in syllabus order. */
export const DRILL_IDS = ["wick-care", "fog-codes", "semaphore", "storm-carry", "bearings", "oil-safe"] as const;
export const DRILL_NAMES: Record<string, string> = {
  "wick-care": "Wick care",
  "fog-codes": "Fog codes",
  semaphore: "Semaphore",
  "storm-carry": "Storm carry",
  bearings: "Bearings",
  "oil-safe": "Oil & bucket",
};

/** Who has completed what (fictional record). */
export const COMPLETIONS: Record<string, boolean[]> = {
  okafor: [true, true, true, true, true, true],
  rill: [true, true, true, true, true, true],
  voss: [true, true, true, true, true, true],
  nwosu: [true, true, true, true, true, false],
  castellan: [true, true, true, true, true, true],
  aldercroft: [true, true, false, true, false, true],
  ibarra: [true, true, true, true, true, true],
  petrov: [true, true, true, false, true, true],
  haddad: [true, true, true, true, true, true],
  lindqvist: [true, true, true, true, true, true],
  duarte: [true, false, true, true, false, true],
  osei: [true, true, false, true, true, false],
  marsh: [true, false, false, true, false, false],
  thane: [true, true, true, true, false, true],
};

export interface SignalWindow {
  id: string;
  name: string;
  station: string;
  time: string;
  keeper: string;
  crewNeeded: number;
  crewSigned: number;
  note: string;
}

export const SIGNAL_WINDOWS: SignalWindow[] = [
  { id: "dawn-vennel", name: "Dawn Watch", station: "North Vennel Light", time: "04:40 – 06:10", keeper: "Maren Okafor", crewNeeded: 3, crewSigned: 2, note: "Light the lamp before the fishing fleet talks itself into the rocks." },
  { id: "morning-gullhaven", name: "Morning Signal", station: "Gullhaven Lookout", time: "07:00 – 08:30", keeper: "Tomas Rill", crewNeeded: 2, crewSigned: 2, note: "Harbour flags up, gull log open, kettle on." },
  { id: "midday-kellan", name: "Midday Check", station: "Kellan Rocks Beacon", time: "12:00 – 12:20", keeper: "Priya Voss", crewNeeded: 1, crewSigned: 1, note: "A short, bright proof that the beacon answers at noon too." },
  { id: "dusk-lowlight", name: "Dusk Lighting", station: "Lowlight Point", time: "18:45 – 19:15", keeper: "Adaeze Nwosu", crewNeeded: 2, crewSigned: 1, note: "One pair of hands short while the mantle is low — bring steady ones." },
  { id: "muster-harrowmere", name: "Nightly Muster", station: "Harrowmere Signal Tower", time: "21:00 – 22:00", keeper: "Wren Thane", crewNeeded: 4, crewSigned: 3, note: "All stations answer in turn. Takes eleven minutes; feels like ceremony." },
  { id: "dusk-anselm", name: "Dusk Lighting", station: "Anselm Head Light", time: "19:05 – 19:35", keeper: "Rosa Ibarra", crewNeeded: 2, crewSigned: 2, note: "Rosa paints, lights, and signs the year in the door. Pretty efficient." },
];

export interface WatchLogEntry {
  time: string;
  station: string;
  text: string;
  tone: "lit" | "relief" | "weather" | "note";
}

export const WATCH_LOG: WatchLogEntry[] = [
  { time: "04:40", station: "North Vennel Light", text: "Lamp lit, twin wicks proved. Maren logged a clean flame and the season's first frost on the glass.", tone: "lit" },
  { time: "05:12", station: "Gullhaven Lookout", text: "Tomas raised the harbour flags and noted three gull strikes before anyone else was awake to argue.", tone: "note" },
  { time: "06:05", station: "Kellan Rocks Beacon", text: "Relief rowed out — Priya relieved by Kwame with fresh gauze and the fog-bell fund tin. Both back dry.", tone: "relief" },
  { time: "07:30", station: "Lowlight Point", text: "Flame height holds at two fingers. Adaeze writes: 'low but honest. Mantle cannot come soon enough.'", tone: "weather" },
  { time: "09:15", station: "Harrowmere Signal Tower", text: "June restocked the relief store: blankets counted, oil tins sealed, storm rota pinned by the door.", tone: "relief" },
  { time: "18:45", station: "Lowlight Point", text: "Dusk lighting with Bram carrying the trimmed spare wick. One pair of hands still wanted — see Signals.", tone: "lit" },
  { time: "21:00", station: "All stations", text: "Nightly Muster answered by six stations. Sable Steps answered with Finn's voice from the steps — lamp still dark, post still held.", tone: "note" },
];

export interface Proposal {
  id: string;
  title: string;
  proposer: string;
  rationale: string;
  forVotes: number;
  againstVotes: number;
  closes: string;
  status: string;
}

export const PROPOSALS: Proposal[] = [
  {
    id: "relight-sable",
    title: "Relight Sable Steps before the spring tides",
    proposer: "Finn Aldercroft",
    rationale: "The lamp has been dark since the October gale. The relight fund covers parts and oil; this vote releases the roster so the crew can climb, fit, and prove the lamp over two weekends.",
    forVotes: 41,
    againstVotes: 3,
    closes: "Closes Fri 20 Dec",
    status: "Quorum reached",
  },
  {
    id: "winter-muster",
    title: "Two keepers on the Nightly Muster through winter",
    proposer: "Wren Thane",
    rationale: "One voice answering eleven minutes of coast is a single point of failure. Pairing keepers thickens the roster and trains juniors on live watches.",
    forVotes: 28,
    againstVotes: 9,
    closes: "Closes Mon 23 Dec",
    status: "Debate open",
  },
  {
    id: "kellan-bell",
    title: "Buy the fog bell for Kellan Rocks",
    proposer: "Priya Voss",
    rationale: "The beacon flashes beautifully and says nothing in fog. A bell Priya can ring from the skerry turns a light into a warning. The campaign already covers the casting.",
    forVotes: 35,
    againstVotes: 5,
    closes: "Closes Fri 20 Dec",
    status: "Quorum reached",
  },
  {
    id: "junior-watch",
    title: "Open a paired Junior Watch (ages 16+)",
    proposer: "Sana Haddad",
    rationale: "Juniors shadow a keeper for a full season of dawn watches before touching a wick alone. Sana will run the semaphore letters; Marta keeps the pairing book.",
    forVotes: 19,
    againstVotes: 12,
    closes: "Closes Sun 29 Dec",
    status: "Debate open",
  },
];

export interface Campaign {
  id: string;
  title: string;
  blurb: string;
  raised: number;
  goal: number;
  donors: number;
  daysLeft: string;
  status: "open" | "funded" | "closing";
  detail: string;
}

export const CAMPAIGNS: Campaign[] = [
  {
    id: "relight-sable-steps",
    title: "Relight Sable Steps",
    blurb: "Parts, oil, and two weekends of crew time to bring the south steps back onto the chart.",
    raised: 18420,
    goal: 24000,
    donors: 96,
    daysLeft: "12 days left",
    status: "open",
    detail: "The lamp glass survived the gale; the mantle frame did not. Fund covers the frame, a season of oil, and the relight weekends. Finn leads the party.",
  },
  {
    id: "winter-stores",
    title: "Winter Oil & Wick Stockpile",
    blurb: "A full season of oil, wicks, and mantles for all seven stations, bought in bulk before the price walks up the cliff.",
    raised: 24000,
    goal: 24000,
    donors: 118,
    daysLeft: "Funded — thank you",
    status: "funded",
    detail: "Fully funded in nine days. June's store shelves are labelled like a tide table now. Lowlight's new mantle is first off the shelf.",
  },
  {
    id: "storm-kits",
    title: "Storm Relief Kits — Harrowmere Families",
    blurb: "Blankets, oil, tins, and lamp glass for households when the storm bell rings and the road closes.",
    raised: 9320,
    goal: 12000,
    donors: 64,
    daysLeft: "6 days left",
    status: "closing",
    detail: "Cleo packs every kit by hand and labels them twice. When the bell rings at Harrowmere, these are the first things down the cliff path.",
  },
  {
    id: "kellan-fog-bell",
    title: "Fog Bell for Kellan Rocks",
    blurb: "A bronze bell and gallows frame so the skerry can be heard, not just seen, in the worst month of the year.",
    raised: 15110,
    goal: 16000,
    donors: 73,
    daysLeft: "4 days left",
    status: "closing",
    detail: "Casting is booked pending the Council vote. Priya has already chosen the note: low, unfriendly, impossible to ignore.",
  },
];

export function fmtMarks(n: number): string {
  // Manual grouping — toLocaleString("en_ZA") throws on small-ICU Node builds.
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function progressPct(raised: number, goal: number): number {
  return Math.min(100, Math.round((raised / goal) * 100));
}
