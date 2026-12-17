"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "../cn";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import {
  meyMapBounds,
  meyMapExpandMinSpan,
  meyMapClampCamera,
  meyMapClampWidth,
  meyMapFitCamera,
  meyMapLinePath,
  meyMapPointInRing,
  meyMapProject,
  meyMapRingCentre,
  meyMapRingPath,
  meyMapZoomAt,
} from "./geo";
import { meyMapTone } from "./kinds";
import type {
  MeyMapBasemap,
  MeyMapBounds,
  MeyMapCamera,
  MeyMapImplProps,
  MeyMapPoint,
  MeyMapProps,
  MeyMapRing,
  MeyMapZone,
} from "./types";
import "./map.css";

/** Attribution required by the ODbL whenever OSM data is shown. */
export const MEY_MAP_ATTRIBUTION = "© OpenStreetMap contributors";
export const MEY_MAP_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";


interface WorldPoint {
  point: MeyMapPoint;
  x: number;
  y: number;
}

interface WorldZone {
  zone: MeyMapZone;
  ring: MeyMapRing;
  cx: number;
  cy: number;
}

/**
 * MeyMap — the living venue map.
 *
 * Stylised SVG over a pre-projected basemap (see `scripts/gen-map.mjs`), with
 * pan, wheel/double-tap zoom, pinch, keyboard and zoom controls. Points and
 * zones are WGS84, so the festival's schedule, legend and map share one
 * source of truth. Every colour comes from the element theme; markers keep a
 * constant screen size because sizes are expressed as a fraction of the
 * camera width.
 *
 * No map SDK, no API key, no runtime tile requests.
 */
export function MeyMap(props: MeyMapProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyMap");
  const Impl = resolveMeyComponent<MeyMapImplProps>(element, "MeyMap", MeyMapFallback);
  return <Impl {...props} element={element} />;
}


function MeyMapFallback({
  element,
  basemap,
  points,
  zones,
  interactive = true,
  initialZoom = 1,
  minZoom = 0.6,
  maxZoom = 12,
  fit = "all",
  height,
  aspect = 2,
  padding = 40,
  activeId,
  onSelect,
  label = "Venue map",
  attribution,
  poster = false,
  footer,
  className,
  style,
}: MeyMapImplProps) {
  const theme = useMeyElementTheme(element);
  const titleId = useId();
  const descId = useId();

  const centre = useMemo(
    () =>
      basemap?.centre ??
      (points && points.length
        ? {
            lat: points.reduce((s, p) => s + p.lat, 0) / points.length,
            lon: points.reduce((s, p) => s + p.lon, 0) / points.length,
          }
        : { lat: 0, lon: 0 }),
    [basemap?.centre, points],
  );

  const worldPoints = useMemo<WorldPoint[]>(
    () =>
      (points ?? []).map((point) => {
        const [x, y] = meyMapProject(point.lat, point.lon, centre);
        return { point, x, y };
      }),
    [points, centre],
  );

  const worldZones = useMemo<WorldZone[]>(
    () =>
      (zones ?? []).map((zone) => {
        const ring = zone.ring.map(([lon, lat]) => meyMapProject(lat, lon, centre));
        const [cx, cy] = meyMapRingCentre(ring);
        return { zone, ring, cx, cy };
      }),
    [zones, centre],
  );

  /** The world box the camera can visit — basemap first, else points/zones. */
  const worldBounds = useMemo<MeyMapBounds>(() => {
    const groups: MeyMapRing[] = [];
    if (basemap) {
      const { minX, minY, maxX, maxY } = basemap.bounds;
      groups.push([
        [minX, minY],
        [maxX, maxY],
      ]);
    }
    for (const p of worldPoints) groups.push([[p.x, p.y]]);
    for (const z of worldZones) groups.push(z.ring);
    const filled = groups.filter((g) => g.length);
    return meyMapBounds(...(filled.length ? filled : [[[0, 0]] as MeyMapRing]));
  }, [basemap, worldPoints, worldZones]);

  const fitBounds = useMemo<MeyMapBounds>(() => {
    if (fit === "venue" && basemap) {
      const { minX, minY, maxX, maxY } = basemap.bounds;
      return { minX, minY, maxX, maxY };
    }
    if (fit === "points") {
      const pts: MeyMapRing = worldPoints.map((p) => [p.x, p.y]);
      const zs: MeyMapRing[] = worldZones.map((z) => z.ring);
      // Clusters/single points: expand to a minimum span so metre padding
      // in the fit camera still means context instead of a smear.
      return meyMapExpandMinSpan(meyMapBounds(pts, ...zs));
    }
    return worldBounds;
  }, [fit, basemap, worldBounds, worldPoints, worldZones]);

  const fitCamera = useMemo(
    () => meyMapFitCamera(fitBounds, aspect, padding, initialZoom),
    [fitBounds, aspect, padding, initialZoom],
  );

  const [camera, setCamera] = useState<MeyMapCamera>(fitCamera);
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  // Re-frame when the data (not the user) changes.
  const fitKey = `${basemap?.venueKey ?? "none"}|${points?.map((p) => p.id).join(",") ?? ""}|${zones
    ?.map((z) => z.id)
    .join(",") ?? ""}|${aspect}|${fit}|${initialZoom}|${padding}`;
  useEffect(() => {
    setCamera(fitCamera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [widthPx, setWidthPx] = useState(800);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => setWidthPx(el.getBoundingClientRect().width || 800);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const live = interactive && !poster;

  const clamp = useCallback(
    (cam: MeyMapCamera) => meyMapClampCamera(cam, worldBounds, aspect),
    [worldBounds, aspect],
  );

  const zoomBy = useCallback(
    (factor: number, fx?: number, fy?: number) => {
      setCamera((cam) => {
        const h = cam.w / aspect;
        const focalX = fx ?? cam.x + cam.w / 2;
        const focalY = fy ?? cam.y + h / 2;
        return clamp(
          meyMapZoomAt(cam, factor, focalX, focalY, aspect, fitCamera.w, minZoom, maxZoom),
        );
      });
    },
    [aspect, clamp, fitCamera.w, minZoom, maxZoom],
  );

  /** Pointer-event camera state — refs, so dragging never re-renders by itself. */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const lastDrag = useRef<{ x: number; y: number } | null>(null);
  const pinch = useRef<{ dist: number; cam: MeyMapCamera } | null>(null);

  const clientToWorld = useCallback((clientX: number, clientY: number) => {
    const el = canvasRef.current;
    if (!el) return [0, 0] as [number, number];
    const rect = el.getBoundingClientRect();
    const cam = cameraRef.current;
    const scale = cam.w / (rect.width || 1);
    return [cam.x + (clientX - rect.left) * scale, cam.y + (clientY - rect.top) * scale] as [
      number,
      number,
    ];
  }, []);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!live) return;
    (e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) lastDrag.current = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), cam: cameraRef.current };
    }
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!live || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid: [number, number] = clientToWorld((a.x + b.x) / 2, (a.y + b.y) / 2);
      if (pinch.current.dist > 0) {
        const factor = dist / pinch.current.dist;
        setCamera(clamp(meyMapZoomAt(pinch.current.cam, factor, mid[0], mid[1], aspect, fitCamera.w, minZoom, maxZoom)));
      }
      return;
    }

    if (lastDrag.current) {
      const dx = e.clientX - lastDrag.current.x;
      const dy = e.clientY - lastDrag.current.y;
      const scale = cameraRef.current.w / (widthPx || 1);
      lastDrag.current = { x: e.clientX, y: e.clientY };
      setCamera((cam) => clamp({ ...cam, x: cam.x - dx * scale, y: cam.y - dy * scale }));
    }
  };

  const endPointer = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      lastDrag.current = null;
      pinch.current = null;
    } else if (pointers.current.size === 1) {
      const [only] = [...pointers.current.values()];
      lastDrag.current = { x: only.x, y: only.y };
      pinch.current = null;
    }
  };

  // Wheel needs a non-passive listener to prevent page scroll while zooming.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !live) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const [fx, fy] = clientToWorld(event.clientX, event.clientY);
      zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, fx, fy);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [live, clientToWorld, zoomBy]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!live) return;
    const step = 0.15;
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowRight":
      case "ArrowUp":
      case "ArrowDown": {
        e.preventDefault();
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        setCamera((cam) => clamp({ ...cam, x: cam.x + dx * cam.w, y: cam.y + dy * (cam.w / aspect) }));
        break;
      }
      case "+":
      case "=":
        e.preventDefault();
        zoomBy(1.25);
        break;
      case "-":
      case "_":
        e.preventDefault();
        zoomBy(1 / 1.25);
        break;
      case "0":
        e.preventDefault();
        setCamera(fitCamera);
        break;
    }
  };

  // Declarative focus: when `activeId` names a point, centre on it.
  const lastFocus = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!live || activeId === lastFocus.current) return;
    lastFocus.current = activeId;
    if (!activeId) return;
    const target = worldPoints.find((p) => p.point.id === activeId);
    if (!target) return;
    const w = meyMapClampWidth(fitCamera.w / 2.2, fitCamera.w, minZoom, maxZoom);
    setCamera(clamp({ x: target.x - w / 2, y: target.y - w / aspect / 2, w }));
  }, [activeId, live, worldPoints, fitCamera.w, minZoom, maxZoom, aspect, clamp]);

  const cam = camera;
  const h = cam.w / aspect;
  const viewBox = `${cam.x} ${cam.y} ${cam.w} ${h}`;
  const pinR = cam.w * 0.011;
  const labelSize = cam.w * 0.013;
  const zoneLabelSize = cam.w * 0.012;

  const showAttribution = attribution ?? Boolean(basemap);

  const highlight = (id: string) => {
    lastFocus.current = id;
    onSelect?.(id);
  };

  return (
    <div
      className={cn("mey-map", className)}
      data-element={element}
      data-mey-map=""
      data-interactive={live ? "true" : "false"}
      style={{ ...theme.vars, ...style }}
    >
      <div
        ref={canvasRef}
        className="mey-map__canvas"
        style={height !== undefined ? { height } : { aspectRatio: String(aspect) }}
        onKeyDown={live ? onKeyDown : undefined}
        tabIndex={live ? 0 : undefined}
        role={live ? "group" : undefined}
        aria-label={live ? `${label} — drag to pan, scroll to zoom` : undefined}
      >
        <svg
          className="mey-map__svg"
          viewBox={viewBox}
          role={live ? "group" : "img"}
          aria-labelledby={`${titleId} ${descId}`}
          onPointerDown={live ? onPointerDown : undefined}
          onPointerMove={live ? onPointerMove : undefined}
          onPointerUp={live ? endPointer : undefined}
          onPointerCancel={live ? endPointer : undefined}
          onDoubleClick={
            live
              ? (e) => {
                  const [fx, fy] = clientToWorld(e.clientX, e.clientY);
                  zoomBy(1.6, fx, fy);
                }
              : undefined
          }
        >
          <title id={titleId}>{label}</title>
          <desc id={descId}>
            {points?.length
              ? `Points: ${points.map((p) => p.label).join(", ")}.`
              : "A stylised street map of the venue."}
          </desc>

          {/* Ground — infinite under pan because it tracks the camera box. */}
          <rect
            x={cam.x}
            y={cam.y}
            width={cam.w}
            height={h}
            fill="var(--mey-map-ground)"
          />

          {basemap && <Basemap basemap={basemap} />}

          {worldZones.map(({ zone, ring, cx, cy }) => {
            const active = activeId === zone.id;
            return (
              <g key={zone.id}>
                <path
                  d={meyMapRingPath(ring)}
                  className={cn("mey-map__zone", active && "mey-map__zone--active")}
                  style={
                    zone.tone
                      ? {
                          stroke: zone.tone,
                          fill: `color-mix(in srgb, ${zone.tone} 16%, transparent)`,
                        }
                      : undefined
                  }
                  onClick={onSelect || live ? () => highlight(zone.id) : undefined}
                />
                <text
                  x={cx}
                  y={cy}
                  className="mey-map__zone-label"
                  style={{ fontSize: zoneLabelSize }}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {zone.label}
                </text>
              </g>
            );
          })}

          {worldPoints.map(({ point, x, y }) => {
            const active = activeId === point.id;
            const tone = meyMapTone(point.kind, point.tone);
            const labelY = y + pinR * 2.1;
            const pointLabel = point.detail ? `${point.label} — ${point.detail}` : point.label;
            const content = (
              <>
                <circle className="mey-map__pin" cx={x} cy={y} r={pinR} style={{ fill: tone }} />
                <circle className="mey-map__point-hit" cx={x} cy={y} r={pinR * 2.4} />
                <text
                  x={x}
                  y={labelY}
                  className="mey-map__label"
                  style={{ fontSize: labelSize }}
                  textAnchor="middle"
                  dominantBaseline="hanging"
                >
                  {point.label}
                </text>
              </>
            );
            const pointClass = cn("mey-map__point", active && "mey-map__point--active");
            if (point.href) {
              return (
                <a key={point.id} href={point.href} aria-label={pointLabel}>
                  <g className={pointClass} onClick={() => highlight(point.id)}>
                    {content}
                  </g>
                </a>
              );
            }
            return (
              <g
                key={point.id}
                className={pointClass}
                role="button"
                tabIndex={0}
                aria-label={pointLabel}
                onClick={() => highlight(point.id)}
                onKeyDown={(e: ReactKeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    highlight(point.id);
                  }
                }}
              >
                {content}
              </g>
            );
          })}
        </svg>

        {live && (
          <div className="mey-map__controls">
            <button
              type="button"
              className="mey-map__control"
              aria-label="Zoom in"
              onClick={() => zoomBy(1.35)}
            >
              +
            </button>
            <button
              type="button"
              className="mey-map__control"
              aria-label="Zoom out"
              onClick={() => zoomBy(1 / 1.35)}
            >
              −
            </button>
            <button
              type="button"
              className="mey-map__control"
              aria-label="Reset view"
              onClick={() => setCamera(fitCamera)}
            >
              ⌂
            </button>
          </div>
        )}
      </div>

      {showAttribution && (
        <div className="mey-map__meta">
          <span>{basemap?.attribution ?? MEY_MAP_ATTRIBUTION}</span>
          <a href={MEY_MAP_COPYRIGHT_URL} target="_blank" rel="noreferrer noopener">
            OSM
          </a>
        </div>
      )}
      {footer && <div className="mey-map__footer">{footer}</div>}
    </div>
  );
}

/** Basemap layers, drawn bottom-up. Pure presentational, no hooks. */
function Basemap({ basemap }: { basemap: MeyMapBasemap }) {
  const { layers } = basemap;
  const roads = (["4", "3", "2", "1"] as const).flatMap((tier) =>
    (layers.road[tier] ?? []).map((line, i) => (
      <path
        key={`r${tier}-${i}`}
        d={meyMapLinePath(line)}
        className={`mey-map__road mey-map__road--${tier}`}
      />
    )),
  );
  return (
    <>
      {layers.water.map((ring, i) => (
        <path key={`w${i}`} d={meyMapRingPath(ring)} className="mey-map__water" />
      ))}
      {layers.green.map((ring, i) => (
        <path key={`g${i}`} d={meyMapRingPath(ring)} className="mey-map__green" />
      ))}
      {layers.building.map((ring, i) => (
        <path key={`b${i}`} d={meyMapRingPath(ring)} className="mey-map__building" />
      ))}
      {layers.rail.map((line, i) => (
        <path key={`t${i}`} d={meyMapLinePath(line)} className="mey-map__rail" />
      ))}
      {roads}
    </>
  );
}

/** Is [lon,lat] inside a zone? Exposed for tests and app-level hit checks. */
export function meyMapZoneContains(zone: MeyMapZone, lat: number, lon: number, centre: { lat: number; lon: number }): boolean {
  const [x, y] = meyMapProject(lat, lon, centre);
  return meyMapPointInRing(x, y, zone.ring.map(([zLon, zLat]) => meyMapProject(zLat, zLon, centre)));
}
