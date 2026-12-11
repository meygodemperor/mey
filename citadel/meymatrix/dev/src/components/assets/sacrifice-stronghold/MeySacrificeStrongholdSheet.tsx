"use client";

import { useMemo } from "react";
import { MeyEyeTag, type MeyMapBasemap } from "@meymatrix/ui";
import { MeyPrintDeck } from "@meymatrix/ui/print";
import { emblemSpec } from "@meymatrix/ui/emblems";
import type { MeyCoreElement } from "@meymatrix/ui/elements";
import basemapJson from "../../../../public/maps/sacrifice-stronghold.json";
import {
  SACRIFICE_ART,
  SACRIFICE_CENTRE,
  SACRIFICE_GRID,
  SACRIFICE_MARKS,
  type SacrificeMark,
} from "./sacrifice";
import "./sacrifice.css";

/**
 * Approach: no CSS custom properties, no transforms. Every position is
 * computed in JS and written as a plain mm coordinate. The dot is the true
 * location; the emblem plate is that dot + NUDGE mm; a leader line is drawn
 * in ONE svg overlay as an explicit segment from dot to plate foot.
 */
/**
 * Radial spread for the four plates clumped around the house: pushed AWAY
 * from the sun's true position so the emblem rings don't touch. The sun is
 * deliberately NOT in this table — it stays exactly on the house.
 * (Angles are outward from the sun; magnitudes scaled for the 64mm eyes.)
 */
const NUDGE: Record<string, [number, number]> = {
  presbyterian: [-20, 42],
  methodist: [-60, 56],
  ethiopian: [-62, 46],
  fatima: [52, 42],
};

const ALIGN_LEFT = new Set<string>([]);

const EYE_BOX_MM = 64;
const ROSTER_EYE_BOX_MM = 14;
/** Cross emblem beside the title. */
const TITLE_EYE_MM = 54;
/** Dot → tag-plate foot. */
const STEM_MM = 6;
/**
 * Pupil centre as a fraction of the eye box's height. Every emblem shares one
 * viewBox (spec.viewBox) and the pupil sits at y=0 in it, so the fraction is
 * identical for all elements — leaders all leave the pupil, never the box.
 */
const PUPIL_FRAC = 0.457;

const EARTH_R = 6378137;
const DEG = Math.PI / 180;

function project(lat: number, lon: number): [number, number] {
  const x = EARTH_R * (lon - SACRIFICE_CENTRE.lon) * DEG * Math.cos(SACRIFICE_CENTRE.lat * DEG);
  const y = -EARTH_R * (lat - SACRIFICE_CENTRE.lat) * DEG;
  return [x, y];
}

function ringPath(ring: [number, number][]): string {
  return `M${ring.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

function linePath(line: [number, number][]): string {
  return `M${line.map(([x, y]) => `${x} ${y}`).join("L")}`;
}

/** One mark, fully resolved to mm coordinates on the 420x480 board. */
interface PlacedMark {
  mark: SacrificeMark;
  /** True location, mm from the board's top-left. */
  dotX: number;
  dotY: number;
  /** Emblem plate's bottom-centre anchor, mm. */
  plateX: number;
  plateY: number;
  /** Pupil centre of the emblem, mm — every leader starts here. */
  pupilX: number;
  pupilY: number;
  nudge: [number, number];
}

function OutlineEye({ element, boxMm }: { element: MeyCoreElement; boxMm: number }) {
  const spec = emblemSpec(element);
  const parts = spec.parts ? [...spec.parts] : [{ name: "surround", d: spec.shape }];
  return (
    <svg
      viewBox={spec.viewBox}
      style={{ height: `${boxMm}mm`, width: `${boxMm}mm` }}
      role="img"
      aria-label={`${element} emblem outline`}
    >
      {parts.map((p) => (
        <path
          key={p.name}
          d={p.d}
          fill="#ffffff"
          stroke="#111111"
          strokeWidth={6}
          strokeLinejoin="round"
          fillRule="evenodd"
          className="colorable"
        />
      ))}
      <path d={spec.eye} fill="#ffffff" stroke="#111111" strokeWidth={6} strokeLinejoin="round" className="colorable" />
      <circle cx={spec.pupil.cx} cy={spec.pupil.cy} r={spec.pupil.r} fill="#111111" stroke="#111111" strokeWidth={2} />
    </svg>
  );
}

function BasemapSvg({ map }: { map: MeyMapBasemap }) {
  const { minX, minY, maxX, maxY } = map.bounds;
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} preserveAspectRatio="none" aria-hidden="true">
      {map.layers.green.map((ring, i) => (
        <path key={`g${i}`} d={ringPath(ring)} fill="#e8e8e8" stroke="none" />
      ))}
      {map.layers.water.map((ring, i) => (
        <path key={`w${i}`} d={ringPath(ring)} fill="#d5d5d5" stroke="none" />
      ))}
      {map.layers.building.map((ring, i) => (
        <path key={`b${i}`} d={ringPath(ring)} fill="#ffffff" stroke="#111111" strokeWidth={1.2} />
      ))}
      {map.layers.rail.map((line, i) => (
        <path key={`t${i}`} d={linePath(line)} fill="none" stroke="#111111" strokeWidth={2} strokeDasharray="7 6" />
      ))}
      {(["4", "3", "2", "1"] as const).flatMap((tier) =>
        (map.layers.road[tier] ?? []).map((line, i) => (
          <path
            key={`r${tier}-${i}`}
            d={linePath(line)}
            fill="none"
            stroke="#111111"
            strokeWidth={{ 1: 7, 2: 5, 3: 3, 4: 1.8 }[tier]}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )),
      )}
    </svg>
  );
}

function usePlaced(): PlacedMark[] {
  const map = basemapJson as unknown as MeyMapBasemap;
  const { minX, minY, maxX, maxY } = map.bounds;
  return useMemo(() => {
    const w = maxX - minX;
    const h = maxY - minY;
    return SACRIFICE_MARKS.map((mark) => {
      const [x, y] = project(mark.lat, mark.lon);
      const dotX = ((x - minX) / w) * SACRIFICE_ART.w;
      const dotY = ((y - minY) / h) * SACRIFICE_ART.h;
      const nudge = NUDGE[mark.id] ?? [0, 0];
      const plateX = dotX + nudge[0];
      const plateY = dotY + nudge[1];
      const plateTop = plateY - (EYE_BOX_MM + STEM_MM);
      return {
        mark,
        dotX,
        dotY,
        plateX,
        plateY,
        pupilX: plateX,
        pupilY: plateTop + PUPIL_FRAC * EYE_BOX_MM,
        nudge,
      };
    });
  }, [minX, minY, maxX, maxY]);
}

/** The full 420x480 board — shared by the preview sheet and the tiled deck. */
function SacrificeBoard() {
  const map = basemapJson as unknown as MeyMapBasemap;
  const placed = usePlaced();

  return (
    <div className="sac-art" role="document" aria-label="Sacrifice Stronghold map board">
      <div className="sac-map">
        <BasemapSvg map={map} />
      </div>

      {/* Emblem plates — plain mm coordinates, centred on the plate anchor. */}
      {placed.map(({ mark, plateX, plateY }) => (
        <div
          key={mark.id}
          className="sac-mark"
          style={{
            left: `${plateX}mm`,
            top: `${plateY - (EYE_BOX_MM + STEM_MM)}mm`,
          }}
        >
          <div className="sac-mark__eye">
            <OutlineEye element={mark.element} boxMm={EYE_BOX_MM} />
          </div>
          <div className="sac-mark__tag">
            <MeyEyeTag element={mark.element} variant="outline" size="sm">
              {mark.label}
            </MeyEyeTag>
          </div>
          <div className="sac-mark__stem" />
        </div>
      ))}

      {/* Leader overlay LAST so it paints above the eye plates: each line
       * runs from the emblem's pupil centre down to its true dot. */}
      <svg
        className="sac-leaders"
        viewBox={`0 0 ${SACRIFICE_ART.w} ${SACRIFICE_ART.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {placed.map(({ mark, dotX, dotY, pupilX, pupilY }) => (
          <line
            key={`lead-${mark.id}`}
            x1={pupilX}
            y1={pupilY}
            x2={dotX}
            y2={dotY}
            stroke="#111111"
            strokeWidth={0.7}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {placed.map(({ mark, dotX, dotY }) => (
          <circle key={`dot-${mark.id}`} cx={dotX} cy={dotY} r={1.2} fill="#111111" />
        ))}
      </svg>

      <div className="sac-band sac-title">
        <span className="sac-title__lockup">
          <span className="sac-title__eye">
            <OutlineEye element="cross" boxMm={TITLE_EYE_MM} />
          </span>
          <h1>Jesus Sacrifice</h1>
        </span>
      </div>

      <div className="sac-band sac-roster">
        <ol>
          {SACRIFICE_MARKS.map((mark, index) => (
            <li key={mark.id}>
              <span className="sac-roster__eye">
                <OutlineEye element={mark.element} boxMm={ROSTER_EYE_BOX_MM} />
              </span>
              <span>
                <span className="sac-roster__n">{String(index + 1).padStart(2, "0")}</span> ·{" "}
                {mark.label} <span className="sac-roster__d">· {mark.element}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function MeySacrificeStrongholdSheet({ bw }: { bw: boolean }) {
  return (
    <>
      {/* Screen-only reference of the whole board. Never printed — a full A4
       * sheet holding a 45%-scale board reads as "too small" next to the
       * full-size tiles, which is exactly the confusion it caused. */}
      <div
        className="mey-print-sheet sac-preview"
        data-mey-bw={bw ? "true" : undefined}
        style={{ width: "210mm", height: "297mm" }}
        role="document"
        aria-label="Sacrifice Stronghold — full board preview"
      >
        <div className="sac-preview__cap">Preview — full 42 × 48 board · not for cutting</div>
        <div className="sac-preview__frame">
          <div className="sac-preview__scale">
            <SacrificeBoard />
          </div>
        </div>
      </div>

      <div className="sac-deck">
        <MeyPrintDeck
          cols={SACRIFICE_GRID.cols}
          rows={SACRIFICE_GRID.rows}
          artW={SACRIFICE_ART.w}
          artH={SACRIFICE_ART.h}
          bleed={SACRIFICE_GRID.bleed}
          pageW={210}
          pageH={297}
          labels={false}
          calBar
          bw={bw}
        >
          <SacrificeBoard />
        </MeyPrintDeck>
      </div>
    </>
  );
}
