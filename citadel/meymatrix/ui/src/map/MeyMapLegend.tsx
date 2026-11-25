"use client";

import type { CSSProperties } from "react";
import type { MeyElement } from "../elements";
import { cn } from "../cn";
import { useMeyElementTheme } from "../brand/MeyMode";
import { useMeyElement } from "../provider/MeyProvider";
import { MEY_MAP_KIND_LABELS } from "./presets";
import { meyMapTone } from "./kinds";
import type { MeyMapPoint, MeyMapZone } from "./types";
import "./map.css";

export interface MeyMapLegendProps {
  /** Element whose palette tints the dots. */
  element?: MeyElement;
  points?: MeyMapPoint[];
  zones?: MeyMapZone[];
  /** Highlighted row. */
  activeId?: string;
  /** Click a row → focus that point/zone. */
  onSelect?: (id: string) => void;
  /** Show the point `detail` after the label. Default true. */
  showDetail?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyMapLegend — the map's index. A plain list, so it is the accessible
 * surface for the map's points and doubles as navigation on mobile.
 */
export function MeyMapLegend({
  element,
  points = [],
  zones = [],
  activeId,
  onSelect,
  showDetail = true,
  className,
  style,
}: MeyMapLegendProps) {
  const ctx = useMeyElement();
  const el = element ?? ctx ?? "way";
  const theme = useMeyElementTheme(el);
  const rows = [
    ...zones.map((z) => ({
      id: z.id,
      label: z.label,
      kind: z.kind,
      tone: z.tone,
      detail: MEY_MAP_KIND_LABELS[z.kind ?? "venue"] ?? "Zone",
    })),
    ...points.map((p) => ({
      id: p.id,
      label: p.label,
      kind: p.kind,
      tone: p.tone,
      detail: p.detail ?? MEY_MAP_KIND_LABELS[p.kind ?? "venue"] ?? "",
    })),
  ];

  return (
    <ul
      className={cn("mey-map-legend", className)}
      data-element={el}
      data-mey-map-legend=""
      style={{ ...theme.vars, ...style }}
    >
      {rows.map((row) => {
        const interactive = Boolean(onSelect);
        const content = (
          <>
            <span
              className="mey-map-legend__dot"
              style={{ "--mey-map-legend-tone": meyMapTone(row.kind, row.tone) } as CSSProperties}
              aria-hidden="true"
            />
            <span className={cn(activeId === row.id && "font-semibold")}>{row.label}</span>
            {showDetail && row.detail && (
              <span className="mey-map-legend__detail">{row.detail}</span>
            )}
          </>
        );
        return (
          <li key={row.id}>
            {interactive ? (
              <button
                type="button"
                className="mey-map-legend__item"
                aria-current={activeId === row.id ? "true" : undefined}
                onClick={() => onSelect?.(row.id)}
              >
                {content}
              </button>
            ) : (
              <span className="mey-map-legend__item">{content}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
