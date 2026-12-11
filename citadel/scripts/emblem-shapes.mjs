#!/usr/bin/env node
/**
 * Emblem circle/ring path builders — one source for correct circle
 * geometry instead of inline heredocs (round 13: a relative-endpoint
 * arc draft auto-scaled its radii into an off-centre disc and cost
 * ~5 minutes and six owner-rejected iterations).
 *
 * Arc endpoints are ABSOLUTE and sit a full diameter apart
 * (endpoint distance == 2r), so the SVG arc never needs to rescale
 * the radii. Never hand-write `a r r ...` relative arcs for circles:
 * generate them here.
 *
 *   named:  import { circlePath, ringPath } from "./emblem-shapes.mjs";
 *   CLI:    node scripts/emblem-shapes.mjs circle <r> [sweep 0|1]
 *           node scripts/emblem-shapes.mjs ring <rOuter> <rInner>
 *
 * Paths are centred on the origin (0,0) in shared-frame coordinates:
 * the eye spans x -111..111, y -59..59.
 */
const fmt = (n) => {
  const s = Number(n.toFixed(3)).toString();
  return s === "-0" ? "0" : s;
};
const sweepFlag = (sweep) => {
  if (sweep === true) return 1;
  if (sweep === false) return 0;
  if (sweep === 0 || sweep === 1) return sweep;
  throw new Error(`sweep must be 0 or 1, got ${JSON.stringify(sweep)}`);
};

/** One full circle of radius `r` centred on the origin, drawn as two
 * absolute-endpoint semicircles (endpoint distance == diameter). */
export function circlePath(r, sweep = 1) {
  if (!Number.isFinite(r) || r <= 0) throw new Error(`circlePath: r must be > 0, got ${r}`);
  const s = sweepFlag(sweep);
  const R = fmt(r);
  return `M ${fmt(-r)} 0 A ${R} ${R} 0 0 ${s} ${R} 0 A ${R} ${R} 0 0 ${s} ${fmt(-r)} 0 Z`;
}

/** Ring (annulus) of outer radius `rOuter` and inner radius `rInner`:
 * outer circle + reversed inner circle, so the hole keeps its winding
 * (or reads correctly under evenodd). `sweep` voices the outer circle. */
export function ringPath(rOuter, rInner, sweep = 1) {
  if (!Number.isFinite(rOuter) || !Number.isFinite(rInner) || rInner <= 0 || rOuter <= rInner) {
    throw new Error(`ringPath: need rOuter > rInner > 0, got outer=${rOuter} inner=${rInner}`);
  }
  const s = sweepFlag(sweep);
  return `${circlePath(rOuter, s)} ${circlePath(rInner, 1 - s)}`;
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "circle") {
  console.log(circlePath(Number(a), b === undefined ? 1 : Number(b)));
} else if (cmd === "ring") {
  console.log(ringPath(Number(a), Number(b)));
} else if (cmd !== undefined) {
  console.error("usage: node scripts/emblem-shapes.mjs circle <r> [sweep 0|1] | ring <rOuter> <rInner>");
  process.exit(1);
}
