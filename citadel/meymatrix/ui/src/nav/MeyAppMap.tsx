import type { ComponentType, CSSProperties } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
import { MeyAxialNav, type MeyAxialNavProps, type MeyNavLinkProps } from "./MeyAxialNav";

/** One page of an app map: a direction eye, its route, and its label. */
export interface MeyAppMapEntry {
  element: MeyCoreElement;
  path: string;
  label: string;
}

export interface MeyAppMap {
  entries: MeyAppMapEntry[];
  /** Element → path, ready for MeyAxialNav `hrefs`. */
  hrefs: Partial<Record<MeyElement, string>>;
  /** Element → label, ready for MeyAxialNav `labels`. */
  labels: Partial<Record<MeyElement, string>>;
  /** The element whose page is `pathname` (longest-prefix match), or null. */
  elementForPath: (pathname: string) => MeyElement | null;
  /** The path seated at `element`, or null. */
  pathForElement: (element: MeyElement) => string | null;
}

/**
 * defineAppMap — codify the seven-direction app pattern (Rounds 8-9):
 * declare pages once, derive every axial-nav wiring table from them.
 * Order matters only for longest-prefix matching; the axial row itself
 * comes from MeyAxialNav's origin seating.
 */
export function defineAppMap(entries: MeyAppMapEntry[]): MeyAppMap {
  const hrefs: Partial<Record<MeyElement, string>> = {};
  const labels: Partial<Record<MeyElement, string>> = {};
  for (const entry of entries) {
    hrefs[entry.element] = entry.path;
    labels[entry.element] = entry.label;
  }
  const elementForPath = (pathname: string): MeyElement | null => {
    let best: MeyAppMapEntry | null = null;
    for (const entry of entries) {
      const matches =
        entry.path === "/"
          ? pathname === "/"
          : pathname === entry.path || pathname.startsWith(`${entry.path}/`);
      if (matches && (!best || entry.path.length > best.path.length)) best = entry;
    }
    return best?.element ?? null;
  };
  const pathForElement = (element: MeyElement) => hrefs[element] ?? null;
  return { entries, hrefs, labels, elementForPath, pathForElement };
}

export interface MeyAppMapNavProps {
  map: MeyAppMap;
  /** Current pathname (from usePathname in the client shell). */
  pathname: string;
  /** Axial seating origin. Default "sun" (the seven direction eyes). */
  origin?: MeyAxialNavProps["origin"];
  /** Explicit base row overriding origin seating. */
  order?: MeyCoreElement[];
  /** Framework link component (e.g. next/link). */
  LinkComponent?: ComponentType<MeyNavLinkProps>;
  /** Accessible name. Default "Primary". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyAppMapNav — MeyAxialNav pre-wired from an app map: the current
 * page's eye enthrones at center automatically. Presentational wrapper;
 * selection state derives from `pathname`, so it stays server-safe.
 */
export function MeyAppMapNav({
  map,
  pathname,
  origin = "sun",
  order,
  LinkComponent,
  label = "Primary",
  className,
  style,
}: MeyAppMapNavProps) {
  return (
    <MeyAxialNav
      origin={origin}
      order={order}
      value={map.elementForPath(pathname)}
      hrefs={map.hrefs}
      labels={map.labels}
      activeHref={pathname}
      LinkComponent={LinkComponent}
      label={label}
      className={className}
      style={style}
    />
  );
}
