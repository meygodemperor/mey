import type { MeyCoreElement } from "@meymatrix/ui/elements";

/**
 * Projection frame — MUST match the committed basemap centre
 * (dev/public/maps/sacrifice-stronghold.json). Markers are absolute WGS84
 * projected into this frame.
 */
export const SACRIFICE_CENTRE = { lat: -33.898243, lon: 18.6256831 } as const;

/** True house pin — 1 Nagenoeg, Boston, Bellville (owner GPS, ~11m from frame centre). */
export const SACRIFICE_HOME = { lat: -33.898150112862254, lon: 18.62573865402092 } as const;

/** Board size, mm — the 42cm x 48cm paste-up board. Exact, not styled. */
export const SACRIFICE_ART = { w: 420, h: 480 } as const;

/** Tiling — 6 sheets of A4 portrait. Trim 140x240, bleed window 170x270. */
export const SACRIFICE_GRID = { cols: 3, rows: 2, bleed: 15 } as const;

export interface SacrificeMark {
  id: string;
  /** Bottom-tag text. */
  label: string;
  lat: number;
  lon: number;
  element: MeyCoreElement;
  home?: boolean;
}

/**
 * The 11 closest churches to the true house pin (re-surveyed Nov 2026),
 * mapped onto the 11 mandala seats, plus Sun over the base.
 * Coords are OSM building pins except kreuzkirche/baptist/methodist
 * (street-geocoded, same treatment).
 * Bubble alternates just outside #11: AFM Dirkie Uys corner (~1.1km, corner
 * unmapped), Vredelust NG (~1.2km), Faith Tabernacle 66 Mabel (number
 * unmapped). Shofar Boston (1502m) is out.
 */
export const SACRIFICE_MARKS: SacrificeMark[] = [
  { id: "presbyterian", label: "Presbyterian", lat: -33.8989305, lon: 18.6246786, element: "fire" },
  { id: "methodist", label: "Methodist", lat: -33.8983611, lon: 18.6242872, element: "air" },
  { id: "ethiopian", label: "Ethiopian Orthodox", lat: -33.9001308, lon: 18.6259068, element: "water" },
  { id: "fatima", label: "Our Lady of Fatima", lat: -33.9003848, lon: 18.6249714, element: "earth" },
  { id: "bellville-wes", label: "NG Bellville-Wes", lat: -33.8965663, lon: 18.622109, element: "sky" },
  { id: "transfiguration", label: "Transfiguration", lat: -33.8961927, lon: 18.6300746, element: "abyss" },
  { id: "bellville", label: "NG Bellville", lat: -33.8993348, lon: 18.6302623, element: "cross" },
  { id: "kreuzkirche", label: "Kreuzkirche", lat: -33.8984883, lon: 18.633808, element: "shadow" },
  { id: "baptist", label: "Baptist", lat: -33.8984621, lon: 18.617351, element: "lightning" },
  { id: "mabel44", label: "The Love Church", lat: -33.8932327, lon: 18.6354835, element: "wheel" },
  { id: "kingdom-hall", label: "Kingdom Hall", lat: -33.9009648, lon: 18.6144891, element: "tree" },
  { id: "base", label: "MeyCitadel", lat: SACRIFICE_HOME.lat, lon: SACRIFICE_HOME.lon, element: "sun", home: true },
];
