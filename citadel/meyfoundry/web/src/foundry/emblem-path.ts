/**
 * Emblem path smoothing (round-2 system review) — pure TS.
 *
 * Canvas emblem decals are authored as coarse polygons (the bat in
 * a 64-box); straight segments read angular at chest size. Chaikin
 * corner-cutting (Chaikin 1974 — iterative subdivision converging
 * to a quadratic uniform B-spline) smooths the outline, with a
 * per-corner cut fraction: sharp tips (wingtips, ears) are cut
 * lightly so the point survives, shallow corners are cut at the
 * classic ¼/¾. Only plain M/L/Z polygons are smoothed; paths with
 * curves/arcs return unchanged (the kit MeyEye sigils never come
 * through here — they are vector specs, not polygons).
 */

export interface PathPoint {
  x: number;
  y: number;
}

/**
 * Parse a plain M/L/Z polygon (attached commands like `M2 26.5`
 * and spaced commands both work); null for anything else.
 */
export function parsePolygonPath(d: string): PathPoint[] | null {
  const tokens = d.match(/[MLZmlz]|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi);
  if (!tokens) return null;
  // residue check: any letter/char the scanner skipped (Q, C, A…)
  // means this is not a plain polygon
  const residue = d
    .replace(/[MLZmlz]|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi, "")
    .replace(/[\s,]/g, "");
  if (residue !== "") return null;
  const pts: PathPoint[] = [];
  let closed = false;
  let cmd: string | null = null;
  let i = 0;
  const isCmd = (t: string) => /[MLZmlz]/.test(t);
  while (i < tokens.length) {
    const tok = tokens[i];
    if (isCmd(tok)) {
      cmd = tok;
      i++;
      if (cmd === "Z" || cmd === "z") {
        closed = true;
        continue;
      }
    }
    if (!cmd || cmd === "Z" || cmd === "z") return null;
    const x = Number(tokens[i]);
    const y = Number(tokens[i + 1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    pts.push({ x, y });
    i += 2;
    // SVG: after M, subsequent pairs are implicit L
    if (cmd === "M" || cmd === "m") cmd = "L";
    // loop: if next token is a number it continues as L pairs;
    // if it is a command the isCmd branch handles it. A bare
    // number where a pair is incomplete fails the finite check.
    if (i < tokens.length && !isCmd(tokens[i])) continue;
  }
  if (!closed || pts.length < 3) return null;
  return pts;
}

/** Interior angle (deg, 0..180) at a polygon corner. */
function cornerAngleDeg(prev: PathPoint, p: PathPoint, next: PathPoint): number {
  const ux = prev.x - p.x, uy = prev.y - p.y;
  const vx = next.x - p.x, vy = next.y - p.y;
  const lu = Math.hypot(ux, uy) || 1e-9;
  const lv = Math.hypot(vx, vy) || 1e-9;
  const cos = Math.min(1, Math.max(-1, (ux * vx + uy * vy) / (lu * lv)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Chaikin-smooth a closed polygon. `iterations` 0 = copy (legacy).
 * Cut fraction grades by corner angle: `sharpCut` at/below
 * `sharpAngleDeg`, the classic 0.25 at/above sharpAngleDeg+35°,
 * linear between — real tips (~40–70°) are cut lightly enough to
 * survive while flats go fully smooth.
 */
export function chaikinSmoothPoints(
  pts: PathPoint[],
  iterations: number,
  sharpAngleDeg = 55,
  sharpCut = 0.12,
): PathPoint[] {
  let current = pts.map((p) => ({ ...p }));
  const iters = Math.max(0, Math.round(iterations));
  const cutFor = (deg: number) => {
    if (deg <= sharpAngleDeg) return sharpCut;
    if (deg >= sharpAngleDeg + 35) return 0.25;
    const t = (deg - sharpAngleDeg) / 35;
    return sharpCut + (0.25 - sharpCut) * t;
  };
  for (let it = 0; it < iters; it++) {
    const n = current.length;
    const cuts = current.map((p, i) =>
      cutFor(cornerAngleDeg(current[(i - 1 + n) % n], p, current[(i + 1) % n])),
    );
    const next: PathPoint[] = [];
    for (let i = 0; i < n; i++) {
      const a = current[i];
      const b = current[(i + 1) % n];
      const fa = cuts[i];
      const fb = cuts[(i + 1) % n];
      next.push({ x: a.x + (b.x - a.x) * fa, y: a.y + (b.y - a.y) * fa });
      next.push({ x: a.x + (b.x - a.x) * (1 - fb), y: a.y + (b.y - a.y) * (1 - fb) });
    }
    current = next;
  }
  return current;
}

/* ---- curve-path resampling (nextgen-2 T1.6) ----
 * The Chaikin parser above only accepts plain M/L/Z polygons;
 * emblem paths with C/Q/A curves (the kit eye, traced references)
 * passed through unsmoothed. `resampleSvgPath` evaluates any SVG
 * path (M/L/H/V/C/S/Q/T/A/Z, absolute + relative) into arc-length-
 * even polylines per subpath — the svg-path-properties role
 * (getPointAtLength equivalent), implemented locally so the bundle
 * stays dependency-free and Node-testable. Cubic/quadratic via
 * adaptive de Casteljau subdivision; arcs via endpoint->centre
 * conversion (SVG spec F.6.5) sampled by angle. */

function cubicAt(p0: PathPoint, p1: PathPoint, p2: PathPoint, p3: PathPoint, t: number): PathPoint {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}
function quadAt(p0: PathPoint, p1: PathPoint, p2: PathPoint, t: number): PathPoint {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}
function subdivCubic(out: PathPoint[], p0: PathPoint, p1: PathPoint, p2: PathPoint, p3: PathPoint, depth: number, tol: number) {
  const d01 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const d12 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const d23 = Math.hypot(p3.x - p2.x, p3.y - p2.y);
  if (depth >= 10 || d01 + d12 + d23 < tol * 4) {
    out.push({ ...p3 });
    return;
  }
  const mid = (a: PathPoint, b: PathPoint, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const q0 = mid(p0, p1, 0.5), q1 = mid(p1, p2, 0.5), q2 = mid(p2, p3, 0.5);
  const r0 = mid(q0, q1, 0.5), r1 = mid(q1, q2, 0.5);
  const m = mid(r0, r1, 0.5);
  subdivCubic(out, p0, q0, r0, m, depth + 1, tol);
  subdivCubic(out, m, r1, q2, p3, depth + 1, tol);
}
function subdivQuad(out: PathPoint[], p0: PathPoint, p1: PathPoint, p2: PathPoint, depth: number, tol: number) {
  const d01 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const d12 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  if (depth >= 10 || d01 + d12 < tol * 4) {
    out.push({ ...p2 });
    return;
  }
  const mid = (a: PathPoint, b: PathPoint) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const q0 = mid(p0, p1), q1 = mid(p1, p2);
  const m = mid(q0, q1);
  subdivQuad(out, p0, q0, m, depth + 1, tol);
  subdivQuad(out, m, q1, p2, depth + 1, tol);
}
/** SVG endpoint arc -> centre param sample (spec F.6.5). */
function arcSample(
  out: PathPoint[],
  from: PathPoint,
  rx: number,
  ry: number,
  xAxisRotationDeg: number,
  largeArc: number,
  sweep: number,
  to: PathPoint,
  tol: number,
) {
  rx = Math.abs(rx) || 1e-6;
  ry = Math.abs(ry) || 1e-6;
  const phi = ((xAxisRotationDeg % 360) * Math.PI) / 180;
  const cosP = Math.cos(phi), sinP = Math.sin(phi);
  const dx = (from.x - to.x) / 2, dy = (from.y - to.y) / 2;
  let x1p = cosP * dx + sinP * dy;
  let y1p = -sinP * dx + cosP * dy;
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s; ry *= s;
  }
  const num = Math.max(0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p);
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let co = den > 0 ? Math.sqrt(num / den) : 0;
  if ((largeArc !== 0) === (sweep !== 0)) co = -co;
  const cxp = co * ((rx * y1p) / ry);
  const cyp = co * ((-ry * x1p) / rx);
  const cx = cosP * cxp - sinP * cyp + (from.x + to.x) / 2;
  const cy = sinP * cxp + cosP * cyp + (from.y + to.y) / 2;
  const angleOf = (ux: number, uy: number, vx: number, vy: number) => {
    const dot = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1e-12);
    let a = Math.acos(Math.min(1, Math.max(-1, dot)));
    if (ux * vy - uy * vx < 0) a = -a;
    return a;
  };
  const ux = (x1p - cxp) / rx, uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx, vy = (-y1p - cyp) / ry;
  const theta1 = angleOf(1, 0, ux, uy);
  let dTheta = angleOf(ux, uy, vx, vy) % (2 * Math.PI);
  if (sweep === 0 && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweep !== 0 && dTheta < 0) dTheta += 2 * Math.PI;
  const estLen = Math.abs(dTheta) * Math.max(rx, ry);
  const steps = Math.max(2, Math.ceil(estLen / Math.max(tol, 0.5)));
  for (let i = 1; i <= steps; i++) {
    const th = theta1 + (dTheta * i) / steps;
    const ex = rx * Math.cos(th), ey = ry * Math.sin(th);
    out.push({ x: cosP * ex - sinP * ey + cx, y: sinP * ex + cosP * ey + cy });
  }
}

/**
 * Resample any SVG path string into polyline subpaths (arc-length
 * even within tolerance). Returns [] on unparsable input.
 * `tol` bounds curve subdivision error in path units (default 0.35
 * of a 64-box — subpixel at 1024px raster).
 */
export function resampleSvgPath(d: string, tol = 0.35): PathPoint[][] {
  const tokens = d.match(/[MCQSTAHVZmlqstahvz]|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi);
  if (!tokens) return [];
  const subpaths: PathPoint[][] = [];
  let current: PathPoint[] = [];
  let cur: PathPoint = { x: 0, y: 0 };
  let start: PathPoint = { x: 0, y: 0 };
  let cmd = "";
  let i = 0;
  let prevCtrl: PathPoint | null = null;
  let prevQuadCtrl: PathPoint | null = null;
  const num = () => Number(tokens[i++]);
  const pushSub = () => {
    if (current.length >= 2) subpaths.push(current);
    current = [];
  };
  const isCmdTok = (t: string | undefined) => t !== undefined && /[A-Za-z]/.test(t);
  while (i < tokens.length) {
    if (isCmdTok(tokens[i])) {
      cmd = tokens[i]!;
      i++;
      if (cmd === "Z" || cmd === "z") {
        if (current.length) current.push({ ...start });
        cur = { ...start };
        pushSub();
        prevCtrl = null; prevQuadCtrl = null;
        continue;
      }
      if (cmd === "M" || cmd === "m") {
        pushSub();
        const rel = cmd === "m";
        const x = num(), y = num();
        cur = rel ? { x: cur.x + x, y: cur.y + y } : { x, y };
        start = { ...cur };
        current = [{ ...cur }];
        cmd = rel ? "l" : "L";
        continue;
      }
    }
    if (!cmd) return subpaths;
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const P = (x: number, y: number): PathPoint => (rel ? { x: cur.x + x, y: cur.y + y } : { x, y });
    if (C === "L") {
      const p = P(num(), num());
      current.push(p); cur = p; prevCtrl = null; prevQuadCtrl = null;
    } else if (C === "H") {
      const x = num();
      const p = { x: rel ? cur.x + x : x, y: cur.y };
      current.push(p); cur = p; prevCtrl = null; prevQuadCtrl = null;
    } else if (C === "V") {
      const y = num();
      const p = { x: cur.x, y: rel ? cur.y + y : y };
      current.push(p); cur = p; prevCtrl = null; prevQuadCtrl = null;
    } else if (C === "C") {
      const p1 = P(num(), num()), p2 = P(num(), num()), p3 = P(num(), num());
      subdivCubic(current, cur, p1, p2, p3, 0, tol);
      prevCtrl = p2; prevQuadCtrl = null; cur = p3;
    } else if (C === "S") {
      const p2 = P(num(), num()), p3 = P(num(), num());
      const p1: PathPoint = prevCtrl ? { x: 2 * cur.x - prevCtrl.x, y: 2 * cur.y - prevCtrl.y } : { ...cur };
      subdivCubic(current, cur, p1, p2, p3, 0, tol);
      prevCtrl = p2; prevQuadCtrl = null; cur = p3;
    } else if (C === "Q") {
      const p1 = P(num(), num()), p2 = P(num(), num());
      subdivQuad(current, cur, p1, p2, 0, tol);
      prevQuadCtrl = p1; prevCtrl = null; cur = p2;
    } else if (C === "T") {
      const p2 = P(num(), num());
      const p1: PathPoint = prevQuadCtrl ? { x: 2 * cur.x - prevQuadCtrl.x, y: 2 * cur.y - prevQuadCtrl.y } : { ...cur };
      subdivQuad(current, cur, p1, p2, 0, tol);
      prevQuadCtrl = p1; prevCtrl = null; cur = p2;
    } else if (C === "A") {
      const rx = num(), ry = num(), rot = num(), large = num(), sweep = num();
      const to = P(num(), num());
      arcSample(current, cur, rx, ry, rot, large, sweep, to, tol * 2);
      prevCtrl = null; prevQuadCtrl = null; cur = to;
    } else {
      return subpaths;
    }
  }
  pushSub();
  return subpaths;
}

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/**
 * Smooth an SVG path string. Returns the input unchanged when
 * iterations ≤ 0. Plain polygons take the legacy angle-graded
 * Chaikin path (byte-identical). Curve/arc paths (nextgen-2 T1.6)
 * are first resampled to arc-length-even polylines, then each
 * closed subpath is Chaikin-smoothed — C/Q/A emblems the old parser
 * rejected now smooth like polygons.
 */
export function smoothEmblemPath(d: string, iterations: number): string {
  if (iterations <= 0) return d;
  const pts = parsePolygonPath(d);
  if (pts) {
    const smooth = chaikinSmoothPoints(pts, iterations);
    const body = smooth.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(p.x)} ${fmt(p.y)}`).join(" ");
    return `${body} Z`;
  }
  const subs = resampleSvgPath(d);
  if (!subs.length) return d;
  const parts: string[] = [];
  for (const sub of subs) {
    if (sub.length < 3) continue;
    // closed subpath when the resampler returned to its start
    const first = sub[0]!, last = sub[sub.length - 1]!;
    const closed = Math.hypot(first.x - last.x, first.y - last.y) < 1e-6;
    const ring = closed ? sub.slice(0, -1) : sub;
    const smooth = chaikinSmoothPoints(ring, iterations);
    const body = smooth.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(p.x)} ${fmt(p.y)}`).join(" ");
    parts.push(closed ? `${body} Z` : body);
  }
  return parts.length ? parts.join(" ") : d;
}
