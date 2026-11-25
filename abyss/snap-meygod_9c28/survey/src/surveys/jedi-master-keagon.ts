import type { SurveyDef, WizardStep } from "@meygod/core";

/**
 * Jedi Master Keagon — the first survey: a master's celebration,
 * 12 Sept 2026, Barcadia 62 Hout St 19:00, then the crawl.
 * Display name doubles as the OG/Facebook title.
 */

const ROSTER = [
  "Andre",
  "Annekin",
  "Brendan",
  "Francios",
  "Hilton",
  "Jaco",
  "Joshua",
  "Keagon",
  "Meyer",
  "Ru Juan",
  "Tiaan O.",
  "Tiaan V.",
];

export interface BarEntry {
  slug: string;
  name: string;
  area: string;
  price: string;
  blurb: string;
  hours: string;
  site?: string;
  ig?: string;
  /** Red-grade geo card, struck by tools/geo (see venues.json). */
  map: string;
}

export const BARS: BarEntry[] = [
  { slug: "barcadia", map: "/maps/bars/barcadia.png", name: "Barcadia", area: "62 Hout St, City Centre", price: "$", blurb: "Free-play arcade bar — Mortal Kombat, Pac-Man, pinball free with any drink. Our 19:00 start.", hours: "Sat 13:00–02:00", site: "https://barcadia.co.za", ig: "https://instagram.com/barcadiaza" },
  { slug: "beerhouse-long", map: "/maps/bars/beerhouse-long.png", name: "Beerhouse on Long", area: "223 Long St", price: "$", blurb: "99 bottles + 25 taps, balcony people-watching, walk-in friendly.", hours: "Tue–Sat 11:00–late", site: "https://beerhouse.co.za" },
  { slug: "tigers-milk-long", map: "/maps/bars/tigers-milk-long.png", name: "Tiger's Milk Long St", area: "44 Long St", price: "$$", blurb: "Burgers + 2-for-1 beers, built for sharing groups of 12.", hours: "Daily 11:00–00:00", site: "https://tigersmilk.co.za" },
  { slug: "village-idiot", map: "/maps/bars/village-idiot.png", name: "The Village Idiot", area: "32 Loop St", price: "$$", blurb: "Dinner flips to DJ dancing till 4am. Late anchor.", hours: "Wed–Sat 18:00–04:00", site: "https://thevillageidiot.co.za" },
  { slug: "house-of-machines", map: "/maps/bars/house-of-machines.png", name: "House of Machines", area: "84 Shortmarket St", price: "$$", blurb: "Rock bar, vinyl nights, live bands, late dancefloor.", hours: "Sat 09:00–02:00", site: "https://houseofmachines.co.za" },
  { slug: "athletic-trade", map: "/maps/bars/athletic-trade.png", name: "Athletic Club + Trade Bar", area: "35 Buitengracht St", price: "$$", blurb: "Vintage sports speakeasy + rooftop. Whole night under one roof.", hours: "Daily to 00:00", site: "https://theathletic.co.za" },
  { slug: "orphanage", map: "/maps/bars/orphanage.png", name: "Orphanage Cocktail Emporium", area: "227 Bree St", price: "$$", blurb: "Victorian speakeasy, theatrical serves, back room holds groups.", hours: "Tue–Sat 17:00–02:00", site: "https://theorphanage.co.za" },
  { slug: "la-parada-bree", map: "/maps/bars/la-parada-bree.png", name: "La Parada Bree", area: "107 Bree St", price: "$$", blurb: "Tapas + gin + trumpet DJs. Best large-group booking on Bree.", hours: "Daily 10:30–02:00", site: "https://laparada.co.za" },
  { slug: "cause-effect", map: "/maps/bars/cause-effect.png", name: "Cause Effect", area: "De Waterkant", price: "$$$", blurb: "Farm-to-bar cocktail kitchen. Go early for food + drinks.", hours: "Daily 10:00–00:00", site: "https://causeandeffect.co.za" },
  { slug: "mothers-ruin", map: "/maps/bars/mothers-ruin.png", name: "Mother's Ruin Gin Bar", area: "219 Bree St", price: "$$", blurb: "100+ gins next door to Orphanage. Easy Bree double-stop.", hours: "Mon–Sat 17:00–02:00" },
  { slug: "tjing-tjing", map: "/maps/bars/tjing-tjing.png", name: "Tjing Tjing Rooftop", area: "165 Longmarket St", price: "$$$", blurb: "Japanese rooftop + lounge. Sunset style upgrade.", hours: "Tue–Sat 16:00–late", site: "https://tjingtjing.co.za" },
  { slug: "secret-gin", map: "/maps/bars/secret-gin.png", name: "The Secret Gin Bar", area: "64A Wale St", price: "$$", blurb: "Through the chocolate shop to 80+ local gins.", hours: "Thu–Sat 15:00–01:00", site: "https://theginbar.co.za" },
  { slug: "fable", map: "/maps/bars/fable.png", name: "Fable Cocktail Bar", area: "Bree & Wale", price: "$$$", blurb: "Storybook luxe, local legends in a glass.", hours: "Fri–Sun 16:00–late" },
  { slug: "art-of-duplicity", map: "/maps/bars/art-of-duplicity.png", name: "Art of Duplicity", area: "9 Mason St (hidden)", price: "$$$", blurb: "Password-entry speakeasy, best Old Fashioned. Pre-book for 12.", hours: "Tue–Sat 17:00–02:00" },
  { slug: "asoka", map: "/maps/bars/asoka.png", name: "Asoka", area: "68 Kloof St, Gardens", price: "$$", blurb: "Fairy-lit lounge under a 150-year tree. Handles 12 easily.", hours: "Daily 18:00–late", site: "https://asoka.za.com" },
  { slug: "kloof-street-house", map: "/maps/bars/kloof-street-house.png", name: "Kloof Street House", area: "30 Kloof St, Gardens", price: "$$", blurb: "Victorian maze + fairy-light garden.", hours: "Tue–Sun 10:00–late", site: "https://kloofstreethouse.co.za" },
  { slug: "dark-horse", map: "/maps/bars/dark-horse.png", name: "The Dark Horse", area: "145 Kloof St, Gardens", price: "$$", blurb: "Rooftop with mountain view. Come early for 12.", hours: "Fri–Sat 13:00–01:00", site: "https://darkhorsebar.co.za" },
  { slug: "yours-truly", map: "/maps/bars/yours-truly.png", name: "Yours Truly", area: "73 Kloof St, Gardens", price: "$", blurb: "Relaxed cheap start, garden + rooftop.", hours: "Daily 07:00–00:00" },
  { slug: "harringtons", map: "/maps/bars/harringtons.png", name: "Harringtons", area: "61 Harrington St, East City", price: "$$$", blurb: "Velvet booths, 4am license. Late-night prestige.", hours: "Fri–Sat 16:00–04:00", site: "https://harringtonstreet.co.za" },
  { slug: "stones-long", map: "/maps/bars/stones-long.png", name: "Stones Long St", area: "166A Long St", price: "$", blurb: "Shooter bar + dancefloor. Fail-safe 3am ending.", hours: "Daily 12:00–04:00", site: "https://stones.co.za" },
];

export const mapsUrlForBar = (b: BarEntry) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name} ${b.area} Cape Town`)}`;

export const SURVEY: SurveyDef = {
  slug: "jedi-master-keagon",
  title: "Jedi Master Keagon",
  description: "Our hero's master's celebration — 12 Sept 2026, Barcadia 19:00, then the crawl.",
  hero: {
    kicker: "Master's celebration",
    title: "Jedi Master Keagon",
    godWord: "ASCENSION",
    subtitle: "Saturday 12 September 2026 · 19:00–20:00 · Barcadia, 62 Hout Street, Cape Town City Centre",
    venue: "Barcadia",
    address: "62 Hout Street, Cape Town City Centre",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Barcadia+62+Hout+Street+Cape+Town",
    countdownTarget: "2026-09-12T19:00:00+02:00",
  },
  fund: { goal: 5000, currency: "ZAR" },
  roster: ROSTER,
  catalogs: {
    bars: BARS.map((b) => ({
      value: b.name,
      label: b.name,
      hint: `${b.area} · ${b.price}`,
      body: b.blurb,
      image: { src: b.map, alt: `Map of ${b.name}, ${b.area}` },
    })),
  },
  fields: [
    { key: "arrival", label: "How will you arrive?", type: "preset-text", presets: ["Uber in at 19:00", "Driving in", "Walking — live close", "Need a lift in"], placeholder: "e.g. Uber in at 19:00, need lift back", visibility: "public" },
    { key: "leave", label: "How will you leave?", type: "preset-text", presets: ["Uber out", "Lift with a car", "Need a lift back", "Staying out late"], placeholder: "e.g. need lift back", visibility: "public" },
    { key: "plusNames", label: "Bringing anyone? Add each name", description: "The headcount is the list — no separate counter.", type: "name-list", max: 4, placeholder: "Type a name, tap +", visibility: "public" },
    { key: "leader", label: "Lead a transport group? (3 cars — Annekin leads Car 1, we need 2 more)", type: "boolean-toggle", visibility: "public" },
    { key: "chaperoneOffer", label: "Could someone with you chaperone a group?", type: "boolean-toggle", visibility: "public" },
    { key: "chaperoneNeed", label: "Want a chaperone in your group?", type: "boolean-toggle", visibility: "private" },
    { key: "want", label: "Who do you want in your group?", description: "Up to 3.", type: "chip-multiselect", options: ROSTER.map((r) => ({ value: r })), max: 3, visibility: "private" },
    { key: "avoid", label: "Who would you rather not?", description: "Up to 3.", type: "chip-multiselect", options: ROSTER.map((r) => ({ value: r })), max: 3, visibility: "private" },
    { key: "bars", label: "Top 3 bars", description: "Tap 3 in order — each card carries its own map.", type: "ranked-cards", optionsFrom: "bars", max: 3, visibility: "public" },
    { key: "giftNote", label: "Gift / Uber contribution note", description: "Pay below, skip freely — the note just tells the crew.", type: "preset-text", presets: ["R300 via PayPal Friday", "Cash on the night", "Into the Uber pool"], placeholder: "e.g. R300 via PayPal on Friday", visibility: "private" },
    { key: "publicNote", label: "Public note for the feed", type: "long-text", placeholder: "Shown next to your Yes", visibility: "public" },
  ],
};

export const STEPS: WizardStep[] = [
  { id: "travel", title: "Travel", description: "One tap if it's simple, words if it's not.", fieldKeys: ["arrival", "leave", "plusNames"] },
  { id: "crew", title: "Cars + crew", description: "3 cars needed. Annekin leads Car 1 — we need 2 more leaders.", fieldKeys: ["leader", "chaperoneOffer", "chaperoneNeed", "want", "avoid"] },
  { id: "bars", title: "Top 3 bars", description: "Twenty rooms, three ranks. The maps remember the way.", fieldKeys: ["bars"] },
  { id: "gift", title: "Gift + note", description: "Give what you can — or nothing. The night provides.", fieldKeys: ["giftNote", "publicNote"] },
];

export interface CarPlan {
  name: string;
  leader: string;
  members: string[];
  chaperone: boolean;
}

// FRONTEND MOCK — live Supabase in phase 2.
export const CARS: CarPlan[] = [
  { name: "Car 1", leader: "Annekin", members: ["Annekin", "Keagon", "Meyer", "Ru Juan"], chaperone: true },
  { name: "Car 2", leader: "Tiaan O.", members: ["Tiaan O.", "Jaco", "Hilton"], chaperone: false },
  { name: "Car 3", leader: "— needed —", members: ["Joshua", "Andre", "Brendan", "Francios"], chaperone: false },
];

export interface MockEntry {
  guest: string;
  attending: boolean;
  arrival?: string;
  plusOnes?: number;
  plusNames?: string[];
  leaderWilling?: boolean;
  bars?: string[];
  donatedZar?: number;
  note?: string;
}

// FRONTEND MOCK — replaced by survey_feed_public view. Public-safe only.
export const MOCK_FEED: MockEntry[] = [
  { guest: "Annekin", attending: true, arrival: "Uber in, need lift back", plusOnes: 0, leaderWilling: true, bars: ["Barcadia", "La Parada Bree", "Orphanage"], donatedZar: 500, note: "Organizing cars — I lead Car 1." },
  { guest: "Keagon", attending: true, arrival: "Walking — live close", plusOnes: 0, bars: ["Barcadia", "Beerhouse Long", "Tiger's Milk Long"], donatedZar: 0, note: "The hero shows up. No gifts needed, just you." },
  { guest: "Tiaan O.", attending: true, arrival: "Driving in, can take 3", plusOnes: 1, leaderWilling: true, bars: ["House of Machines", "Barcadia", "Mother's Ruin"], donatedZar: 300, note: "Happy to lead Car 2." },
  { guest: "Brendan", attending: false, note: "Stuck at work — raise one for me." },
];

export const MOCK_RAISED = 1250;
