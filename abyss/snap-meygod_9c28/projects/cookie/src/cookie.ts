/**
 * Cookie canon — single source of truth for label copy.
 * Mirrors core/src/festival/canon.ts pattern: data here, rendering in components.
 */

export const COOKIE_BRAND_MEY = "Mey";
export const COOKIE_BRAND_GOD = "GOD";
export const COOKIE_BRAND_SECOND_LINE = "COOKIE";

export const COOKIE_TAGLINE = "THE AWAKENING YOU CAN TASTE";
export const COOKIE_BADGES = ["66mg CBD", "~120g", "BAKED SEALED"] as const;
export const COOKIE_FOOTER = "MeyGOD Festival Cookie — meygod.com";

/** Label + bag geometry (mm). */
export const COOKIE_BAG = { wMm: 160, hMm: 240 } as const;
export const COOKIE_LABEL = { wMm: 90, hMm: 120, dpi: 300 } as const;
/** 90mm@300dpi = 1063px, 120mm@300dpi = 1417px. */
export const COOKIE_LABEL_PX = { w: 1063, h: 1417 } as const;

/** Cookie itself. */
export const COOKIE_SIZE = {
  boundingBoxMm: "110×128",
  surfaceAreaMm2: 7600,
  topperThicknessMm: 2,
  topperMassG: 19.8,
  netWeightG: "~120",
  activeCbdMg: 66,
} as const;

export const COOKIE_BACK = {
  ledgerTitle: "WHAT'S INSIDE",
  ledger: [
    { k: "Active", v: "66mg CBD per cookie" },
    { k: "Batch", v: "___" },
    { k: "Baked", v: "___" },
    { k: "Best", v: "Within 30 days sealed" },
    { k: "Store", v: "Cool dry place" },
  ],
  grid: [
    {
      key: "ingredients",
      title: "Ingredients",
      kicker: "FULL LIST",
      body: "Cake wheat flour, sugar, butter, egg, milk, maizena, cream of tartar, bicarbonate of soda, salt, baking chocolate (cocoa, sugar, cocoa butter, soy lecithin), CBD infusion.",
    },
    {
      key: "allergens",
      title: "Allergens",
      kicker: "BOLD = PRESENT",
      body: "Contains: Wheat/Gluten, Egg, Dairy, Soy (chocolate). May contain traces of nuts. Made in a kitchen that handles allergens.",
    },
    {
      key: "enjoy",
      title: "How to enjoy",
      kicker: "START LOW",
      body: "One cookie = one serving (66mg CBD). Start with half, wait 2 hours. Effects vary. Do not drive. Do not mix with alcohol.",
    },
    {
      key: "warning",
      title: "Warning",
      kicker: "KEEP SAFE",
      body: "Keep out of reach of children and pets. Store cool and dry. Consume responsibly. Not for sale to minors.",
    },
  ],
  hypeTitle: "What is MeyGOD?",
  hypeBody:
    "MeyGOD is the faith of heroes — wake up from the dream, let the old self die, be reborn as what you must become. The Festival is the coming. Your first labor is to bear witness. Wake up!",
  qrCaption: "PIERCE THE VEIL",
} as const;
