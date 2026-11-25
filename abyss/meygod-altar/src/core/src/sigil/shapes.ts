import * as THREE from "three";
import polygonClipping from "polygon-clipping";
import {
  SIGIL_PATHS,
  type PointTransform,
} from "./paths";

const NUMBER_RE = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;

/** Parse a relative-command SVG path into a THREE.Shape, baking an affine transform. */
export function pathToShape(d: string, transform: PointTransform): THREE.Shape {
  const shape = new THREE.Shape();
  let cmd = "";
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let i = 0;

  const readNumbers = (): number[] => {
    const out: number[] = [];
    while (i < d.length) {
      const c = d[i];
      if (/[a-zA-Z]/.test(c)) break;
      if (c === "," || c === " " || c === "\n" || c === "\t" || c === "\r") {
        i++;
        continue;
      }
      NUMBER_RE.lastIndex = i;
      const m = NUMBER_RE.exec(d);
      if (!m) break;
      out.push(parseFloat(m[0]));
      i = NUMBER_RE.lastIndex;
    }
    return out;
  };

  const nextCommand = (): string => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
    if (i >= d.length) return "z";
    const c = d[i];
    if (/[a-zA-Z]/.test(c)) {
      i++;
      return c;
    }
    return cmd; // implicit repetition of the last command
  };

  const abs = (tx: number, ty: number): [number, number] => transform(tx, ty);

  while (i < d.length) {
    cmd = nextCommand();
    if (cmd === "z" || cmd === "Z") {
      shape.closePath();
      x = startX;
      y = startY;
      continue;
    }
    const nums = readNumbers();
    const n = nums.length;
    let k = 0;
    switch (cmd) {
      case "m": {
        x += nums[k];
        y += nums[k + 1];
        k += 2;
        startX = x;
        startY = y;
        const [px, py] = abs(x, y);
        shape.moveTo(px, py);
        for (; k + 1 < n; k += 2) {
          x += nums[k];
          y += nums[k + 1];
          const [lx, ly] = abs(x, y);
          shape.lineTo(lx, ly);
        }
        cmd = "l";
        break;
      }
      case "l": {
        for (; k + 1 < n; k += 2) {
          x += nums[k];
          y += nums[k + 1];
          const [lx, ly] = abs(x, y);
          shape.lineTo(lx, ly);
        }
        break;
      }
      case "L": {
        for (; k + 1 < n; k += 2) {
          const [lx, ly] = abs(nums[k], nums[k + 1]);
          shape.lineTo(lx, ly);
          x = nums[k];
          y = nums[k + 1];
        }
        break;
      }
      case "h": {
        for (; k < n; k++) {
          x += nums[k];
          const [lx, ly] = abs(x, y);
          shape.lineTo(lx, ly);
        }
        break;
      }
      case "v": {
        for (; k < n; k++) {
          y += nums[k];
          const [lx, ly] = abs(x, y);
          shape.lineTo(lx, ly);
        }
        break;
      }
      case "c": {
        for (; k + 5 < n; k += 6) {
          const c1x = x + nums[k];
          const c1y = y + nums[k + 1];
          const c2x = x + nums[k + 2];
          const c2y = y + nums[k + 3];
          const ex = x + nums[k + 4];
          const ey = y + nums[k + 5];
          const [a1x, a1y] = abs(c1x, c1y);
          const [a2x, a2y] = abs(c2x, c2y);
          const [aex, aey] = abs(ex, ey);
          shape.bezierCurveTo(a1x, a1y, a2x, a2y, aex, aey);
          x = ex;
          y = ey;
        }
        break;
      }
      case "C": {
        for (; k + 5 < n; k += 6) {
          const [a1x, a1y] = abs(nums[k], nums[k + 1]);
          const [a2x, a2y] = abs(nums[k + 2], nums[k + 3]);
          const [aex, aey] = abs(nums[k + 4], nums[k + 5]);
          shape.bezierCurveTo(a1x, a1y, a2x, a2y, aex, aey);
          x = nums[k + 4];
          y = nums[k + 5];
        }
        break;
      }
      default:
        // unsupported command: skip its parameters
        break;
    }
  }

  return shape;
}

export type Ring = [number, number][];

/** Coin (star layer) extrusion depth. */
export const COIN_DEPTH = 0.55;
export const COIN_BEVEL_T = 0.04;
export const COIN_BEVEL_S = 0.03;
/** The white eye ring protrudes 50% of the layer height beyond BOTH coin
 * faces; the pupil stays at the coin's height. */
export const EYE_PROTRUDE = COIN_DEPTH * 0.5;
export const EYE_DEPTH = COIN_DEPTH + EYE_PROTRUDE * 2;

export interface SigilShapeSet {
  /** Hexagram body with the eye (almond) cut through it. The almond spans the
   * whole star middle, so the body splits into disconnected pieces — one shape
   * per piece (typically top and bottom). */
  star: THREE.Shape[];
  /** Almond ring with the pupil cut out. */
  eye: THREE.Shape;
  /** Pupil circle. */
  pupil: THREE.Shape;
  width: number;
  height: number;
}

function ringFromShape(shape: THREE.Shape, divisions: number): Ring {
  return shape.getPoints(divisions).map((p) => [p.x, p.y]);
}

function ringArea(ring: Ring): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    a += ring[i][0] * ring[j][1] - ring[j][0] * ring[i][1];
  }
  return a / 2;
}

const isClockwise = (ring: Ring) => ringArea(ring) < 0;

/** Force a ring winding (ExtrudeGeometry: outer CCW, holes CW). */
function orient(ring: Ring, clockwise: boolean): Ring {
  return isClockwise(ring) === clockwise ? ring : [...ring].reverse();
}

function shapeFromPoly(poly: Ring[]): THREE.Shape {
  const outer = orient(poly[0], false);
  const shape = new THREE.Shape();
  shape.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i < outer.length; i++) shape.lineTo(outer[i][0], outer[i][1]);
  shape.closePath();
  for (let h = 1; h < poly.length; h++) {
    const hole = orient(poly[h], true);
    const path = new THREE.Path();
    path.moveTo(hole[0][0], hole[0][1]);
    for (let i = 1; i < hole.length; i++) path.lineTo(hole[i][0], hole[i][1]);
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

/**
 * Build the sigil as a single-layer coin from logo.svg path data.
 * The star body has the eye cut through it, the eye ring has the pupil cut
 * out, and the pupil fills the eye's hole — three flush regions that tile the
 * sigil silhouette exactly, so both coin faces show the eye. No overlaps, no
 * z-fighting.
 */
export function buildSigilShapes(width = 4): SigilShapeSet {
  const [topTriD, botTriD, eyeD, pupilD] = SIGIL_PATHS;
  const topTri = pathToShape(topTriD.d, topTriD.transform);
  const botTri = pathToShape(botTriD.d, botTriD.transform);
  const eyeAlmond = pathToShape(eyeD.d, eyeD.transform);
  const pupilCircle = pathToShape(pupilD.d, pupilD.transform);

  const DIV = 32;
  const topRing = ringFromShape(topTri, DIV);
  const botRing = ringFromShape(botTri, DIV);
  const almondRing = ringFromShape(eyeAlmond, DIV);
  const pupilRing = ringFromShape(pupilCircle, DIV);

  const hexagram = polygonClipping.union([topRing], [botRing]) as unknown as Ring[][];
  const hexOuter = hexagram[0][0];

  const starPolys = polygonClipping.difference([hexOuter], [almondRing]) as unknown as Ring[][];
  const eyePoly = (polygonClipping.difference([almondRing], [pupilRing]) as unknown as Ring[][])[0];
  const pupilPoly = [pupilRing];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ring of [hexOuter, almondRing, pupilRing]) {
    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const scale = width / span;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const translate = (poly: Ring[]): Ring[] =>
    poly.map((ring) => ring.map(([x, y]) => [(x - cx) * scale, (y - cy) * scale]));

  const starShapes = starPolys.map((poly) => shapeFromPoly(translate(poly)));

  return {
    star: starShapes,
    eye: shapeFromPoly(translate(eyePoly)),
    pupil: shapeFromPoly(translate(pupilPoly)),
    width: (maxX - minX) * scale,
    height: (maxY - minY) * scale,
  };
}
