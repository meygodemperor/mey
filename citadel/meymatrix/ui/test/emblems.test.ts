import { describe, expect, it } from "vitest";
import { ELEMENTS, elementMeta } from "../src/elements";
import { EMBLEMS, EMBLEM_EYE_WIDTH, viewportForEye } from "../src/emblems";

describe("EMBLEMS", () => {
  it("covers every element", () => {
    expect(Object.keys(EMBLEMS).sort()).toEqual(ELEMENTS.map((e) => e.id).sort());
  });

  it("shares one identical master eye and pupil everywhere", () => {
    const specs = Object.values(EMBLEMS);
    expect(new Set(specs.map((s) => s.eye)).size).toBe(1);
    for (const s of specs) {
      expect(s.pupil).toEqual({ cx: 0, cy: 0, r: 49.352 });
    }
  });

  it("accents resolve from the hand-authored elements table", () => {
    for (const e of ELEMENTS) {
      expect(EMBLEMS[e.id].accent).toBe(elementMeta(e.id).accent);
    }
  });

  it("every element shares one pupil-centered viewBox", () => {
    const boxes = new Set(Object.values(EMBLEMS).map((s) => s.viewBox));
    expect(boxes.size).toBe(1);
    const [x, y, w, h] = [...boxes][0].split(" ").map(Number);
    expect([x, y, w, h].every(Number.isFinite)).toBe(true);
    expect(w).toBeGreaterThan(0);
    expect(h).toBeGreaterThan(0);
    // pupil rest center == canvas center (serialization rounding tolerance)
    expect(Math.abs(x + w / 2)).toBeLessThan(0.01);
    expect(Math.abs(y + h / 2)).toBeLessThan(0.01);
  });

  it("size means eye width: every element renders the same eye px", () => {
    expect(EMBLEM_EYE_WIDTH).toBe(222);
    for (const s of Object.values(EMBLEMS)) {
      const vbw = Number(s.viewBox.split(" ")[2]);
      for (const eyePx of [64, 140, 222, 500]) {
        const width = viewportForEye(s.viewBox, eyePx);
        // rendered eye px round-trips exactly
        expect(width * (EMBLEM_EYE_WIDTH / vbw)).toBeCloseTo(eyePx, 9);
        // rendered pupil px is uniform too
        expect(s.pupil.r * (width / vbw)).toBeCloseTo(eyePx * (49.352 / 222), 9);
      }
    }
  });

  it("shape paths are real geometry inside the viewBox (arc/line commands, coordinates in bounds)", () => {
    // Parse every shape/part path command-by-command (absolute and
    // relative), converting relative endpoints to absolute points:
    // each path must carry an arc or line command, arc radii/flags must
    // be sane, and every endpoint/control point must lie inside the
    // emblem's VIEW_BOX. This replaces the old `shape.length > 100`
    // heuristic, which waved through off-centre discs (round 13).
    const ARITY: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
    const checkPath = (d: string, viewBox: string) => {
      const [vx, vy, vw, vh] = viewBox.split(" ").map(Number);
      const minX = vx, maxX = vx + vw, minY = vy, maxY = vy + vh;
      const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
      let i = 0;
      let cmd = "";
      let cx = 0, cy = 0, sx = 0, sy = 0;
      let hasArcOrLine = false;
      const inBounds = (x: number, y: number) => x >= minX - 1e-6 && x <= maxX + 1e-6 && y >= minY - 1e-6 && y <= maxY + 1e-6;
      const point = (px: number, py: number, rel: boolean) => {
        const ax = rel ? cx + px : px;
        const ay = rel ? cy + py : py;
        expect(inBounds(ax, ay), `coordinate (${ax}, ${ay}) outside viewBox "${viewBox}" in ${d.slice(0, 60)}…`).toBe(true);
        return [ax, ay] as const;
      };
      while (i < tokens.length) {
        if (/[A-Za-z]/.test(tokens[i])) {
          cmd = tokens[i++];
          if (cmd.toUpperCase() === "Z") { cx = sx; cy = sy; continue; }
        }
        expect(cmd, `path numbers without a command in ${d.slice(0, 60)}…`).not.toBe("");
        const upper = cmd.toUpperCase();
        const rel = cmd === cmd.toLowerCase();
        const arity = ARITY[upper];
        expect(arity, `unknown path command ${cmd}`).toBeDefined();
        let firstPair = true;
        while (i < tokens.length && !/[A-Za-z]/.test(tokens[i])) {
          const vals = tokens.slice(i, i + arity).map(Number);
          expect(vals.length).toBe(arity);
          i += arity;
          // After the first Moveto pair, remaining pairs are implicit Lineto.
          const eff = upper === "M" && !firstPair ? "L" : upper;
          if (eff === "A") {
            hasArcOrLine = true;
            const [rx, ry, , largeArc, sweep] = vals;
            expect(rx).toBeGreaterThan(0);
            expect(ry).toBeGreaterThan(0);
            expect(rx).toBeLessThanOrEqual(vw);
            expect(ry).toBeLessThanOrEqual(vh);
            expect([0, 1]).toContain(largeArc);
            expect([0, 1]).toContain(sweep);
            [cx, cy] = point(vals[5], vals[6], rel);
          } else if (eff === "L") {
            hasArcOrLine = true;
            [cx, cy] = point(vals[0], vals[1], rel);
          } else if (eff === "M") {
            [cx, cy] = point(vals[0], vals[1], rel);
            if (firstPair) { sx = cx; sy = cy; }
          } else if (eff === "H") {
            const ax = rel ? cx + vals[0] : vals[0];
            expect(ax >= minX - 1e-6 && ax <= maxX + 1e-6, `H coordinate ${ax} outside viewBox`).toBe(true);
            cx = ax;
          } else if (eff === "V") {
            const ay = rel ? cy + vals[0] : vals[0];
            expect(ay >= minY - 1e-6 && ay <= maxY + 1e-6, `V coordinate ${ay} outside viewBox`).toBe(true);
            cy = ay;
          } else if (eff === "C") {
            point(vals[0], vals[1], rel); point(vals[2], vals[3], rel);
            [cx, cy] = point(vals[4], vals[5], rel);
          } else if (eff === "S" || eff === "Q") {
            point(vals[0], vals[1], rel);
            [cx, cy] = point(vals[2], vals[3], rel);
          } else if (eff === "T") {
            [cx, cy] = point(vals[0], vals[1], rel);
          }
          firstPair = false;
        }
      }
      expect(hasArcOrLine, `path has no arc/line command: ${d.slice(0, 60)}…`).toBe(true);
    };
    for (const s of Object.values(EMBLEMS)) {
      expect(s.shape).toMatch(/^[Mm]/);
      checkPath(s.shape, s.viewBox);
      for (const part of s.parts ?? []) checkPath(part.d, s.viewBox);
      expect(s.eye.length).toBeGreaterThan(100);
    }
  });
});
