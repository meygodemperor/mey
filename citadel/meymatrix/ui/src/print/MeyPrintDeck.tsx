"use client";

import type { CSSProperties, ReactNode } from "react";
import { tileRects, tileMarks, type PrintTile } from "./tileRects";
import { MeyPrintMarks, type MeyPrintMarkOptions } from "./MeyPrintMarks";
import "./print.css";

export interface MeyPrintDeckProps {
  /** Tile grid over the artwork. */
  cols: number;
  rows: number;
  /** Full artwork size, mm. Children must render exactly this wide. */
  artW: number;
  artH: number;
  /** Bleed band on ALL four sides of every tile, mm. Always present. Default 15. */
  bleed?: number;
  /** Sheet size, mm. Default A4 portrait. */
  pageW?: number;
  pageH?: number;
  /** Stage size, mm. Defaults to the page (unrotated). */
  stageW?: number;
  stageH?: number;
  /** Rotate a landscape stage 90° into a portrait page. Default false. */
  rotateStage?: boolean;
  /** Trim rectangle + corner ticks (never page-spanning). Default true. */
  trim?: boolean;
  /** Corner tick overhang past each trim corner, mm. Default = bleed, so
   * ticks reach exactly the dotted bleed lines. */
  crop?: number;
  /** Dashed bleed-boundary rect. Default true. */
  bleedGuide?: boolean;
  /** Tiny sheet labels (R1C1). Default true. */
  labels?: boolean;
  /** Registration on edge midpoints as well as corners. Default true. */
  midpoints?: boolean;
  /** Registration mark styling. */
  mark?: MeyPrintMarkOptions;
  /** Calibration bar (length mm) on the first sheet. Default false. */
  calBar?: boolean | number;
  /** Black-and-white marker mode. */
  bw?: boolean;
  children: ReactNode;
}

const mm = (n: number) => `${n}mm`;

// Thin keyline weight shared by trim, ticks and bleed, mm.
const KEY = 0.35;

function SheetOverlay({
  tile,
  total,
  pageW,
  pageH,
  sW,
  sH,
  rotateStage,
  winX,
  winY,
  trim,
  crop,
  bleedGuide,
  labels,
  midpoints,
  mark,
  cal,
}: {
  tile: PrintTile;
  total: number;
  pageW: number;
  pageH: number;
  sW: number;
  sH: number;
  rotateStage: boolean;
  winX: number;
  winY: number;
  trim: boolean;
  crop: number;
  bleedGuide: boolean;
  labels: boolean;
  midpoints: boolean;
  mark?: MeyPrintMarkOptions;
  cal: number | null;
}) {
  // Stage coords of an artwork point: window origin + offset into bleed box.
  const sx = (ax: number) => winX + (ax - tile.bleed.x);
  const sy = (ay: number) => winY + (ay - tile.bleed.y);
  // Stage space → overlay space. The overlay is NOT rotated: when the stage
  // turns 90° into a portrait page, the overlay already lives in page space,
  // so rotated print carries no transformed registration ink (transformed ink
  // past the page box makes printers shrink the whole job to fit, and the
  // paper comes out smaller than the preview). Rotation maps stage (x, y) to
  // page (pageW - y, x); rects swap w/h.
  const mapPt = (x: number, y: number) => (rotateStage ? { x: pageW - y, y: x } : { x, y });
  const mapRect = (x: number, y: number, w: number, h: number) =>
    rotateStage ? { x: pageW - (y + h), y: x, w: h, h: w } : { x, y, w, h };
  const t = tile.trim;
  const pts = tileMarks(tile, midpoints).map((p) => mapPt(sx(p.x), sy(p.y)));
  // Trim rectangle corners in stage coords, for the outline + crop ticks.
  const cx0 = sx(t.x);
  const cy0 = sy(t.y);
  const cx1 = sx(t.x + t.w);
  const cy1 = sy(t.y + t.h);
  // Crop ticks as stage rects (with real thickness), then mapped: a stage
  // horizontal tick becomes a page vertical bar when rotated, and the class
  // follows the mapped orientation.
  const stageTicks = [
    { x: cx0 - crop, y: cy0, w: crop, h: KEY },
    { x: cx1, y: cy0, w: crop, h: KEY },
    { x: cx0 - crop, y: cy1, w: crop, h: KEY },
    { x: cx1, y: cy1, w: crop, h: KEY },
    { x: cx0, y: cy0 - crop, w: KEY, h: crop },
    { x: cx1, y: cy0 - crop, w: KEY, h: crop },
    { x: cx0, y: cy1, w: KEY, h: crop },
    { x: cx1, y: cy1, w: KEY, h: crop },
  ].map((r) => mapRect(r.x, r.y, r.w, r.h));
  const trimBox = mapRect(cx0, cy0, t.w, t.h);
  const bleedBox = mapRect(winX, winY, tile.bleed.w, tile.bleed.h);
  // Space below the window in overlay coords; the cal bar sits centred in it.
  const overH = rotateStage ? pageH : sH;
  const spaceBelow = overH - (bleedBox.y + bleedBox.h);
  // Label sits just above the mapped trim corner, in overlay space.
  const labelPt = mapPt(cx0, cy0);
  return (
    <div className="mey-print-overlay" aria-hidden="true">
      {trim && (
        <>
          <span
            className="mey-print-trim"
            style={{ left: `${trimBox.x}mm`, top: `${trimBox.y}mm`, width: `${trimBox.w}mm`, height: `${trimBox.h}mm` }}
          />
          {stageTicks.map((s, i) =>
            s.w >= s.h ? (
              <span
                key={i}
                className="mey-print-crop-h"
                style={{ left: `${s.x}mm`, top: `${s.y}mm`, width: `${s.w}mm` }}
              />
            ) : (
              <span
                key={i}
                className="mey-print-crop-v"
                style={{ left: `${s.x}mm`, top: `${s.y}mm`, height: `${s.h}mm` }}
              />
            ),
          )}
        </>
      )}
      {bleedGuide && (
        <span
          className="mey-print-bleed"
          style={{
            left: `${bleedBox.x}mm`,
            top: `${bleedBox.y}mm`,
            width: `${bleedBox.w}mm`,
            height: `${bleedBox.h}mm`,
          }}
        />
      )}
      <MeyPrintMarks points={pts} {...mark} />
      {labels && (
        <span className="mey-print-label" style={{ left: `${labelPt.x + 1.5}mm`, top: `${labelPt.y - 5}mm` }}>
          {`R${tile.r + 1}C${tile.c + 1} · ${tile.index + 1}/${total}`}
        </span>
      )}
      {cal !== null && spaceBelow >= 12 && (
        <span className="mey-print-cal" style={{ bottom: `${spaceBelow / 2 - 4}mm` }}>
          <span className="mey-print-cal__bar" style={{ width: `${cal}mm` }}>
            {Array.from({ length: Math.max(1, Math.round(cal / 10)) }, (_, i) => (
              <span key={i} />
            ))}
          </span>
          <span className="mey-print-cal__label">{`${cal} mm — must read exactly ${cal} mm on paper`}</span>
        </span>
      )}
    </div>
  );
}

/**
 * MeyPrintDeck — tiled print sheets with correct registration.
 *
 * Renders one page per tile. Each sheet shows its tile plus the bleed band
 * (always, all four sides); a trim rectangle with short corner ticks marks
 * the cut line (nothing reaches the page edge, so no sheet ever spills to
 * a second page). Registration marks sit centred on the tile corners
 * (+midpoints) in an unclipped overlay above the artwork. A corner shared
 * by two tiles is the same artwork point on both sheets, so overlaying the
 * marks registers the sheets exactly.
 *
 * The overlay is deliberately NOT rotated: when `rotateStage` turns the
 * artwork stage 90° into a portrait page, the overlay already lives in page
 * space (coordinates are mapped stage → page). Rotated registration ink
 * past the page box makes printers shrink the whole job to fit while the
 * preview stays exact — the overlay stays untransformed so paper matches
 * preview 1:1. Only the artwork window rides the rotated stage.
 */
export function MeyPrintDeck({
  cols,
  rows,
  artW,
  artH,
  bleed = 15,
  pageW = 210,
  pageH = 297,
  stageW,
  stageH,
  rotateStage = false,
  trim = true,
  crop,
  bleedGuide = true,
  labels = true,
  midpoints = true,
  mark,
  calBar = false,
  bw = false,
  children,
}: MeyPrintDeckProps) {
  const tiles = tileRects({ cols, rows, artW, artH, bleed });
  const sW = stageW ?? (rotateStage ? pageH : pageW);
  const sH = stageH ?? (rotateStage ? pageW : pageH);
  const total = tiles.length;
  const calLen = calBar === true ? 100 : calBar === false ? null : calBar;

  return (
    <div className="mey-print-deck">
      {tiles.map((tile, i) => {
        // window (bleed box) centred in the stage
        const winX = (sW - tile.bleed.w) / 2;
        const winY = (sH - tile.bleed.h) / 2;
        if (winX < 3 - 1e-6 || winY < 3 - 1e-6) {
          console.error(
            `MeyPrintDeck: tile ${tile.index} window ${tile.bleed.w.toFixed(1)}x${tile.bleed.h.toFixed(1)} overflows stage ${sW}x${sH}`,
          );
        }
        const stageStyle = {
          width: mm(sW),
          height: mm(sH),
          ...(rotateStage
            ? ({
                "--mp-stage-w": mm(sW),
                "--mp-stage-h": mm(sH),
                "--mp-page-w": mm(pageW),
              } as CSSProperties)
            : undefined),
        };
        return (
          <div
            key={tile.index}
            className="mey-print-sheet"
            data-mey-bw={bw ? "true" : undefined}
            style={{ width: mm(pageW), height: mm(pageH) }}
          >
            <div
              className={rotateStage ? "mey-print-stage mey-print-stage-rot" : "mey-print-stage"}
              style={stageStyle}
            >
              <div
                className="mey-print-window"
                style={{
                  left: mm(winX),
                  top: mm(winY),
                  width: mm(tile.bleed.w),
                  height: mm(tile.bleed.h),
                }}
              >
                <div
                  className="mey-print-art"
                  style={{
                    width: mm(artW),
                    height: mm(artH),
                    left: mm(-tile.bleed.x),
                    top: mm(-tile.bleed.y),
                  }}
                >
                  {children}
                </div>
              </div>
            </div>
            <SheetOverlay
              tile={tile}
              total={total}
              pageW={pageW}
              pageH={pageH}
              sW={sW}
              sH={sH}
              rotateStage={rotateStage}
              winX={winX}
              winY={winY}
              trim={trim}
              crop={crop ?? bleed}
              bleedGuide={bleedGuide}
              labels={labels}
              midpoints={midpoints}
              mark={mark}
              cal={i === 0 ? calLen : null}
            />
          </div>
        );
      })}
    </div>
  );
}
