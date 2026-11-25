import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";

/** What a point or zone means. Drives the tone and the legend grouping. */
export type MeyMapKind =
  | "venue"
  | "gate"
  | "stage"
  | "vendor"
  | "food"
  | "comp"
  | "game"
  | "talk"
  | "wc"
  | "info"
  | "firstaid"
  | "parking"
  | "arcade"
  | "lounge";

/** A single labelled position on the map. Coordinates are WGS84. */
export interface MeyMapPoint {
  id: string;
  lat: number;
  lon: number;
  label: string;
  kind?: MeyMapKind;
  /** Link target — renders the marker as an anchor. */
  href?: string;
  /** One-line detail shown in the legend / tooltip. */
  detail?: string;
  /** Override the kind tone (any CSS color). */
  tone?: string;
}

/** A filled area — a festival zone, a field, a hall. Ring is lon,lat pairs. */
export interface MeyMapZone {
  id: string;
  label: string;
  kind?: MeyMapKind;
  /** Polygon ring as [lon, lat] pairs. First point is not repeated. */
  ring: [number, number][];
  /** Override the kind tone (any CSS color). */
  tone?: string;
}

/** Local-map metres: x east, y south, origin at the basemap centre. */
export type MeyMapRing = [number, number][];
export type MeyMapLine = [number, number][];

/** Road tiers, drawn thin→thick so casing order never matters. */
export type MeyMapRoadClass = "1" | "2" | "3" | "4";

/** World-space extent in local metres. */
export interface MeyMapBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * A committed, pre-projected basemap. Produced by `scripts/gen-map.mjs`
 * (Overpass → simplified local metres), so the runtime never touches a tile
 * server, a key, or the network. Points are decimetres-rounded in the JSON.
 */
export interface MeyMapBasemap {
  version: 1;
  venueKey: string;
  centre: { lat: number; lon: number };
  bounds: MeyMapBounds;
  layers: {
    water: MeyMapRing[];
    green: MeyMapRing[];
    building: MeyMapRing[];
    rail: MeyMapLine[];
    road: Partial<Record<MeyMapRoadClass, MeyMapLine[]>>;
  };
  attribution?: string;
}

/** A venue preset — canonical facts plus the basemap window. */
export interface MeyMapVenue {
  key: string;
  label: string;
  address?: string;
  city?: string;
  lat: number;
  lon: number;
  /** Radius in metres requested from Overpass when generating the basemap. */
  radius: number;
  /** OSM type/id of the venue footprint, when known. */
  osm?: string;
  capacity?: number;
  operator?: string;
  mapsUrl?: string;
}

/** Camera in world metres: top-left corner + viewport width. Height derives
 * from the map's aspect ratio. */
export interface MeyMapCamera {
  x: number;
  y: number;
  w: number;
}

export interface MeyMapProps {
  /** Element whose theme scopes the map. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Pre-projected basemap. Omit to render points/zones on a blank ground. */
  basemap?: MeyMapBasemap;
  points?: MeyMapPoint[];
  zones?: MeyMapZone[];
  /** Enable drag / wheel / pinch / keyboard / controls. Default true. */
  interactive?: boolean;
  /** Initial camera width in metres. Omit to fit the venue/points. */
  initialZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  /** What the initial camera frames. Default "all". */
  fit?: "venue" | "points" | "all";
  /** CSS height. Default uses `aspect` instead. */
  height?: number | string;
  /** Width:height ratio when `height` is unset. Default 2 (the unveil slot). */
  aspect?: number;
  /** Extra world metres around the fitted content. Default 40. */
  padding?: number;
  /** Highlight (and optionally drive the camera to) one point or zone. */
  activeId?: string;
  /** Fired when a point/zone is activated. */
  onSelect?: (id: string) => void;
  /** Accessible name. Default "Venue map". */
  label?: string;
  /** Show the OSM attribution line. Default true when `basemap` is set. */
  attribution?: boolean;
  /** Static render: no controls, no listeners. For print and email. */
  poster?: boolean;
  /** Rendered under the map (buttons, links, legend). */
  footer?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export interface MeyMapImplProps extends MeyMapProps {
  element: MeyElement;
}
