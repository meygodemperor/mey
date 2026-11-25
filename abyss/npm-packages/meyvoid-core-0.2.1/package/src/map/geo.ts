/**
 * geo — shared map canon. Pure math + presets, no React, no canvas:
 * scripts and sites read from here so every map centers the same way.
 * (Tile math parity with MeyGOD geo; grade colors are brand-supplied.)
 */

export interface VenuePreset {
  key: string;
  label: string;
  lon: number;
  lat: number;
  zoom: number;
  /** Fractional extra zoom applied by upscaling tiles. */
  zoomIn: number;
}

/** Stellenbosch town center — swapped for the exact Unveil venue when confirmed. */
export const STELLENBOSCH: VenuePreset = {
  key: "stellenbosch",
  label: "Stellenbosch, Western Cape",
  lon: 18.8607,
  lat: -33.9347,
  zoom: 16,
  zoomIn: 1.15,
};

export const VENUE_PRESETS: Record<string, VenuePreset> = {
  [STELLENBOSCH.key]: STELLENBOSCH,
};

/** Slippy-map tile math (Web Mercator). */
export const lonToTileX = (lon: number, z: number): number => ((lon + 180) / 360) * 2 ** z;

export const latToTileY = (lat: number, z: number): number => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z;
};

/** Keyless OSM raster tile URL. Fetch politely (see OSM tile usage policy). */
export const osmTileUrl = (z: number, x: number, y: number): string =>
  `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

export const OSM_USER_AGENT = "meyvoid-geo/1.0";

/** Attribution line — render wherever a generated map is shown (OSM license). */
export const OSM_ATTRIBUTION = "© OpenStreetMap contributors";

/** Standard venue map canvas: 2:1 landscape, 7×7 tiles around the venue. */
export const MAP_CANVAS_W = 1400;
export const MAP_CANVAS_H = 700;
export const MAP_TILES_PER_SIDE = 7;
