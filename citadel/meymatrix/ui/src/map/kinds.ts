import type { MeyMapKind } from "./types";

/**
 * Kind → tone. Values are CSS custom-property references so the map keeps its
 * element voice; pass `tone` on a point/zone to override one item.
 */
export const MEY_MAP_KIND_TONE: Record<MeyMapKind, string> = {
  venue: "var(--mey-map-accent)",
  gate: "var(--mey-map-ink)",
  stage: "var(--mey-map-accent)",
  vendor: "var(--mey-map-ink)",
  food: "var(--mey-map-ink)",
  comp: "var(--mey-map-accent)",
  game: "var(--mey-map-accent2, var(--mey-map-accent))",
  talk: "var(--mey-map-accent2, var(--mey-map-accent))",
  wc: "var(--mey-map-ink)",
  info: "var(--mey-map-accent)",
  firstaid: "var(--mey-map-ink)",
  parking: "var(--mey-map-ink)",
  arcade: "var(--mey-map-accent2, var(--mey-map-accent))",
  lounge: "var(--mey-map-ink)",
};

export function meyMapTone(kind: MeyMapKind | undefined, override?: string): string {
  return override ?? MEY_MAP_KIND_TONE[kind ?? "venue"];
}
