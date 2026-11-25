/** QR SVG string renderer — same geometry as `<MeyQR/>` (shared layout).
 * Modules + finders + a centered plaque; the live eye is composed on top by
 * `MeyQR` (no baked sigil here, so the eye can move). */
import { finderOrigin, qrLayout, QR_PLAQUE_PAD_MODULES } from "./layout";

export interface QrSvgOpts {
  /** Module color. */
  fg?: string;
  /** Background fill. `null` = transparent. */
  bg?: string | null;
  /** Center plaque fill (behind the eye). Default null = no box — the eye
   * overlaps the code directly. */
  plaque?: string | null;
  /** Render resolution in px (vector; scaled to the display size). */
  px?: number;
  /** Center keep-out side in modules (0 = no plaque). */
  sigilModules?: number;
  /** Rounded (styled) vs. square modules. */
  style?: "standard" | "styled";
  idPrefix?: string;
}

function nestSvg(wraps: string[], inner: string): string {
  let node = inner;
  for (let i = wraps.length - 1; i >= 0; i--) {
    node = `<g transform="${wraps[i]}">${node}</g>`;
  }
  return node;
}

export function qrSvg(url: string, opts: QrSvgOpts = {}): string {
  const {
    fg = "#111111",
    bg = null,
    plaque = null,
    px = 1200,
    sigilModules = 11,
    style = "styled",
    idPrefix = "qr",
  } = opts;

  const L = qrLayout(url, sigilModules);
  const m = Math.max(2, Math.floor(px / L.total));
  const W = L.total * m;
  const X = (r: number, c: number): [number, number] => [
    (c + L.quiet) * m,
    (r + L.quiet) * m,
  ];

  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" style="color:${fg}">`;
  if (bg) s += `<rect width="${W}" height="${W}" fill="${bg}"/>`;

  const sq = style === "standard";
  const cellRx = sq ? 0 : Math.floor(m / 3);
  for (const [r, c] of L.cells) {
    const [x, y] = X(r, c);
    s += `<rect x="${x}" y="${y}" width="${m}" height="${m}" rx="${cellRx}" fill="currentColor"/>`;
  }

  // finders: outer ring + center dot; ring punched via mask (bg-agnostic)
  for (const [fr, fc] of [
    [0, 0],
    [0, -1],
    [-1, 0],
  ] as Array<[number, number]>) {
    const [or_, oc] = finderOrigin(fr, fc, L.size);
    const [x, y] = X(or_, oc);
    const id = `${idPrefix}-fring-${or_}-${oc}`;
    const outerRx = sq ? 0 : Math.floor(m * 1.4);
    const innerRx = sq ? 0 : Math.max(1, Math.floor(m / 2));
    const dotRx = sq ? 0 : Math.max(1, Math.floor(m / 3));
    s += `<mask id="${id}"><rect x="${x}" y="${y}" width="${7 * m}" height="${7 * m}" rx="${outerRx}" fill="#fff"/><rect x="${x + m}" y="${y + m}" width="${5 * m}" height="${5 * m}" rx="${innerRx}" fill="#000"/></mask>`;
    s += `<g mask="url(#${id})"><rect x="${x}" y="${y}" width="${7 * m}" height="${7 * m}" fill="currentColor"/></g>`;
    s += `<rect x="${x + 2 * m}" y="${y + 2 * m}" width="${3 * m}" height="${3 * m}" rx="${dotRx}" fill="currentColor"/>`;
  }

  // Optional centre plaque. Default null → the live eye overlaps the code
  // directly (no white box); pass a fill to keep a clean hole.
  if (sigilModules > 0 && plaque) {
    const ps = (sigilModules + QR_PLAQUE_PAD_MODULES) * m;
    s += `<rect x="${(W - ps) / 2}" y="${(W - ps) / 2}" width="${ps}" height="${ps}" rx="${Math.floor(m * 1.2)}" fill="${plaque}"/>`;
  }

  s += "</svg>";
  return s;
}

export { nestSvg };
