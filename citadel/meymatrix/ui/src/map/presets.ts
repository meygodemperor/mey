import type { MeyMapVenue } from "./types";

/**
 * Canonical venue presets. Facts verified against Nominatim/Overpass
 * (OSM `way/794356162`) and the City of Cape Town facility page.
 *
 * Note: the football ground "Bellville Stadium" (Vasco da Gama) is a
 * different place at ≈ -33.8754, 18.6266. Do not mix them up.
 */
export const BELLVILLE_ATHLETICS: MeyMapVenue = {
  key: "bellville-athletics",
  label: "Bellville Athletics Stadium",
  address: "Carl Cronje Drive, Bellville, Cape Town, 7530",
  city: "Bellville, Western Cape",
  lat: -33.8805777,
  lon: 18.6332426,
  /** Display window half-height (metres); width = 2 × this. Mirrors the
   * generator's bellville preset so the committed JSON and these facts agree. */
  radius: 700,
  osm: "way/794356162",
  capacity: 7800,
  operator: "City of Cape Town",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=-33.8805777,18.6332426",
};

export const MEY_MAP_VENUES: Record<string, MeyMapVenue> = {
  [BELLVILLE_ATHLETICS.key]: BELLVILLE_ATHLETICS,
};

/** Legend-friendly labels for every map kind. */
export const MEY_MAP_KIND_LABELS: Record<string, string> = {
  venue: "Venue",
  gate: "Gates",
  stage: "Stage",
  vendor: "Vendors",
  food: "Food",
  comp: "Cosplay",
  game: "Games",
  talk: "Talks",
  wc: "Washrooms",
  info: "Info",
  firstaid: "First aid",
  parking: "Parking",
  arcade: "Arcade",
  lounge: "Lounge",
};
