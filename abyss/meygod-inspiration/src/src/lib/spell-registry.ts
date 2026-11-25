import { MANDALA_SLOTS } from "@/components/MeyMandala";
import { SLUG_SLOTS, type MandalaSlotId } from "@/lib/trials/mandala-geometry";
import type { EyeVariant } from "@/eye";

/** The rune set — pages are spell sequences cast from these seven glyphs.
 * Glyph names are elements (air/earth/abyss/sun…), never trial names. */

export type GlyphId = MandalaSlotId | "sun";

interface GlyphMeta {
  variant: EyeVariant;
  brand: string;
  title: string;
}

const SLOT_META = Object.fromEntries(
  MANDALA_SLOTS.map((s) => [s.id, { variant: s.variant, brand: s.brand }]),
) as Record<MandalaSlotId, { variant: EyeVariant; brand: string }>;

const SLOT_TITLES: Record<MandalaSlotId, string> = {
  sky: "Transcend",
  fire: "Challenge",
  air: "Meditation",
  water: "Saga",
  earth: "Trials",
  abyss: "Citadel",
};

export const GLYPH_META: Record<GlyphId, GlyphMeta> = {
  ...Object.fromEntries(
    (Object.keys(SLOT_META) as MandalaSlotId[]).map((id) => [
      id,
      { ...SLOT_META[id], title: SLOT_TITLES[id] },
    ]),
  ) as Record<MandalaSlotId, GlyphMeta>,
  sun: { variant: "god", brand: "#ff0606", title: "MeyGOD — Hero" },
};

/** First-glyph home for each rune — drives the nav slot swap. */
export const GLYPH_HREF: Record<GlyphId, string> = {
  sun: "/hero",
  fire: "/challenge",
  sky: "/transcend",
  air: "/meditation",
  water: "/saga",
  abyss: "/citadel",
  earth: "/trials",
};

/** The page-spell registry — every page holds exactly one sequence, and
 * every sequence begins with MeyGOD (sun). Landing is empty (no spell);
 * singles are sun + the direction; /trials/* pages run sun → earth → rite
 * (meditation is sun+earth+air). URLs stay human; the sequence is the
 * spell, registered here. */
export const PAGE_SPELLS: Record<string, GlyphId[]> = {
  "/": [],
  "/hero": ["sun"],
  "/challenge": ["sun", "fire"],
  "/transcend": ["sun", "sky"],
  "/meditation": ["sun", "air"],
  "/saga": ["sun", "water"],
  "/citadel": ["sun", "abyss"],
  // /trials redirects to /trials/power — same page, same spell. This
  // entry is the alias record (validation coverage, never rendered).
  "/trials": ["sun", "earth"],
  ...Object.fromEntries(
    Object.entries(SLUG_SLOTS).map(([slug, slot]) => [`/trials/${slug}`, ["sun", "earth", slot]]),
  ),
};

/** Every route the site serves — the registry must cover all of these. */
const KNOWN_ROUTES = [
  "/",
  "/hero",
  "/challenge",
  "/transcend",
  "/meditation",
  "/saga",
  "/citadel",
  "/trials",
  ...Object.keys(SLUG_SLOTS).map((slug) => `/trials/${slug}`),
];

export function sequenceForPage(pathname: string): GlyphId[] {
  return PAGE_SPELLS[pathname] ?? [];
}

if (process.env.NODE_ENV !== "production") {
  const seen = new Map<string, string>();
  for (const [page, seq] of Object.entries(PAGE_SPELLS)) {
    const key = seq.join("+");
    if (seen.has(key)) {
      console.error(`[spell-registry] duplicate sequence [${key}]: ${seen.get(key)} and ${page}`);
    } else {
      seen.set(key, page);
    }
  }
  for (const route of KNOWN_ROUTES) {
    if (!(route in PAGE_SPELLS)) {
      console.warn(`[spell-registry] no sequence registered for ${route}`);
    }
  }
}
