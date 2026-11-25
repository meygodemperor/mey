import type { FestivalEvent } from "@meygod/core";
import { CANON_FESTIVAL_EVENT } from "@meygod/core";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://festival.meygod.com";
const SURVEY_URL = process.env.NEXT_PUBLIC_SURVEY_URL || "https://survey.meygod.com";

/**
 * Ascension (Jedi Master Keagon) — the festival mirror of the survey:
 * same night, same hero, stone-tablet hype + a road to the survey.
 * Deliberately NOT the canon structure: the crawl route, the survey stone,
 * the witness book. Nothing else.
 */
export const JEDI_MASTER_KEAGON: FestivalEvent = {
  ...CANON_FESTIVAL_EVENT,
  slug: "jedi-master-keagon",
  title: "Ascension",
  godWord: "ASCENSION",
  tagline: "A hero's master's celebration",
  venue: "Barcadia",
  city: "Cape Town",
  address: "62 Hout Street, Cape Town City Centre",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Barcadia+62+Hout+Street+Cape+Town",
  timeLabel: "19:00 SAST",
  dayLabel: "Saturday 12 September 2026",
  footNote: "Meet 19:00–20:00. Then the crawl: Bree → Long → Kloof.",
  mapImage: { src: "/maps/barcadia-hout-st.png", alt: "Map of Barcadia, 62 Hout Street, Cape Town" },
  qrImage: { src: "/qr-ascension.png", alt: "QR code — Ascension, 12 Sept at Barcadia", caption: "Share the ascension" },
  shareTitle: "Ascension — 12 Sept, Barcadia. Come witness Keagon rise.",
  shareUrl: `${SITE_URL}/jedi-master-keagon`,
  countdownTarget: "2026-09-12T19:00:00+02:00",
  sections: {
    worldTitle: "The crawl it opens",
    worldSubtitle: "One arcade to start them, then the city. All walkable, no car needed.",
    world: [
      { key: "start", title: "Barcadia", kicker: "19:00 · the muster", body: "Free-play arcade bar — Mortal Kombat, Pac-Man, pinball free with any drink. Games while quiet, cheap beers, the whole crew in one room.", color: "#ffffff", glyph: "ॐ" },
      { key: "bree", title: "Bree Street", kicker: "The corridor", body: "La Parada, Orphanage, Mother's Ruin — tapas, theatrical cocktails, 100+ gins. The celebration toast happens here.", color: "#facc15", glyph: "ई" },
      { key: "long", title: "Long Street", kicker: "The anchor", body: "Beerhouse balcony, Tiger's Milk for the table, Village Idiot when dinner flips to dancing. Volume over prestige.", color: "#fb923c", glyph: "व" },
      { key: "kloof", title: "Kloof Street", kicker: "The gardens", body: "Asoka's fairy-lit tree, Kloof Street House maze, Dark Horse rooftop. The soft landing — or the second wind.", color: "#22c55e", glyph: "स" },
      { key: "late", title: "The late close", kicker: "If the night demands", body: "Harringtons till 4am for prestige, Stones till 4am for chaos. The fail-safe ending when nothing else is open.", color: "#60a5fa", glyph: "क" },
      { key: "hero", title: "The Hero", kicker: "The reason", body: "Keagon. Master's degree. The crawl exists because he became. Raise one for the becoming.", color: "#ef4444", glyph: "श" },
    ],
    worldFoot: "Start Barcadia 19:00, drift Bree → Long → Kloof. Vote your Top 3 in the survey.",
    beatsTitle: "How the night runs",
    beatsSubtitle: "Four beats. One ascension.",
    beats: [
      { key: "gather", title: "Gather", body: "19:00–20:00, Barcadia, 62 Hout St. Free-play games, cheap beers, the crew assembles. No latecomer left behind — the survey knows who needs a lift." },
      { key: "crawl", title: "The crawl", body: "Bree corridor → Long anchor. Three cars stand ready, led by heroes who raised their hands in the survey. Groups seat wants, never avoids." },
      { key: "toast", title: "The toast", body: "Somewhere with low light and high proof, we raise it to Keagon — the master's degree, the death of the old self, the eye opening." },
      { key: "close", title: "The close", body: "Kloof gardens or a 4am fail-safe. Ubers pooled from the gift fund. Everyone home. No hero left on Long Street." },
    ],
    hypeTitle: "Your crew, your call",
    hypeBody: "Twelve heroes. Three cars. Twenty bars. The survey sorts it all — travel, groups, Top 3 bars, gifts and Ubers. Two minutes, then the night runs itself.",
    hypeButtons: [
      { label: "Take the survey", href: `${SURVEY_URL}/jedi-master-keagon` },
      { label: "Browse the bars", href: `${SURVEY_URL}/jedi-master-keagon/bars` },
    ],
    pillarsTitle: "The night's economy",
    pillarsSubtitle: "Gifts in, Ubers out. Every cent accounted.",
    pillars: [
      { key: "gifts", title: "Gift the hero", body: "One pooled gift for the master's degree — no awkward envelopes, no duplicate toasters. Give via PayPal on the survey stone." },
      { key: "ubers", title: "Ride the night", body: "Late-night Ubers draw from the same pool. Nobody strands, nobody overpays. The fund is the caravan." },
      { key: "cars", title: "Drive the crew", body: "Three cars, three leaders, every seat mapped from survey answers. Wants kept, avoids honored, chaperones covered." },
    ],
    pillarsFoot: "Give what you can. The night provides the rest.",
  },
  witness: {
    heading: "Join the crawl",
    intro: "Write your name in the book of those who witnessed the ascension.",
    quote: "Wake up. Level up.",
    cta: "Count me in",
    pendingCta: "Writing your name...",
    successLine: "Written. Saturday, you rise.",
  },
};

const REGISTRY: Record<string, FestivalEvent> = {
  "jedi-master-keagon": JEDI_MASTER_KEAGON,
};

export function getFestivalEvent(slug?: string | string[]): FestivalEvent | undefined {
  if (!slug || (Array.isArray(slug) && slug.length === 0)) return undefined;
  const key = Array.isArray(slug) ? slug.join("/") : slug;
  return REGISTRY[key];
}
