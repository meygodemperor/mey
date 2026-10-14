/** QR SVG string renderer — same geometry as <MeyQR/> (shared layout).
 * MeySigil emblem drawn from locked variants geometry (no raster needed). */
import { EYE_BRANDS, type MeyEyeBrand } from "../eye/brands";
import { finderOrigin, qrLayout } from "./layout";

export interface QrSvgOpts {
  brand?: MeyEyeBrand;
  fg?: string;
  /** sigil surround color; defaults to fg (posters). Tickets: white fg + yellow sigil. */
  accent?: string;
  /** sigil pupil color; defaults to near-black. Set to fg/accent for an all-brand mark. */
  pupil?: string;
  bg?: string | null;
  px?: number;
  sigilModules?: number;
  plaque?: string;
  style?: "standard" | "styled";
  idPrefix?: string;
}

function lum(hex: string): number {
  let s = hex.replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * lin(parseInt(s.slice(0, 2), 16)) +
    0.7152 * lin(parseInt(s.slice(2, 4), 16)) +
    0.0722 * lin(parseInt(s.slice(4, 6), 16))
  );
}

export function qrContrast(fg: string, bg: string | null): number | null {
  if (!bg) return null;
  const a = lum(fg);
  const b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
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
    brand = "cult",
    fg = "#FFE600",
    accent,
    bg = null,
    px = 1200,
    sigilModules = 11,
    plaque = "#ffffff",
    pupil = "#030d07",
    style = "styled",
    idPrefix = "qr",
  } = opts;
  if (bg) {
    const ratio = qrContrast(fg, bg);
    if (ratio !== null && ratio < 3) {
      throw new Error(`fg ${fg} on bg ${bg}: contrast ${ratio.toFixed(2)} < 3.0`);
    }
  }
  const spec = EYE_BRANDS[brand];
  const sigilAccent = accent ?? fg;
  // overlay mode (plaque="none"): modules run UNDER the sigil — it sits on
  // top like a logo-QR sticker. Otherwise the center is cleared for a plaque.
  const overlay = plaque === "none";
  const L = qrLayout(url, overlay ? 0 : sigilModules);
  const m = Math.max(2, Math.floor(px / L.total));
  const W = L.total * m;
  const X = (r: number, c: number): [number, number] => [(c + L.quiet) * m, (r + L.quiet) * m];

  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">`;
  if (bg) s += `<rect width="${W}" height="${W}" fill="${bg}"/>`;

  const sq = style === "standard";
  const cellRx = sq ? 0 : Math.floor(m / 3);
  for (const [r, c] of L.cells) {
    const [x, y] = X(r, c);
    s += `<rect x="${x}" y="${y}" width="${m}" height="${m}" rx="${cellRx}" fill="${fg}"/>`;
  }

  // finders: outer ring + center dot; ring punched via mask (bg-agnostic)
  for (const [fr, fc] of [[0, 0], [0, -1], [-1, 0]] as Array<[number, number]>) {
    const [or_, oc] = finderOrigin(fr, fc, L.size);
    const [x, y] = X(or_, oc);
    const id = `${idPrefix}-fring-${or_}-${oc}`;
    const outerRx = sq ? 0 : Math.floor(m * 1.4);
    const innerRx = sq ? 0 : Math.max(1, Math.floor(m / 2));
    const dotRx = sq ? 0 : Math.max(1, Math.floor(m / 3));
    s += `<mask id="${id}"><rect x="${x}" y="${y}" width="${7 * m}" height="${7 * m}" rx="${outerRx}" fill="#fff"/><rect x="${x + m}" y="${y + m}" width="${5 * m}" height="${5 * m}" rx="${innerRx}" fill="#000"/></mask>`;
    s += `<g mask="url(#${id})"><rect x="${x}" y="${y}" width="${7 * m}" height="${7 * m}" fill="${fg}"/></g>`;
    s += `<rect x="${x + 2 * m}" y="${y + 2 * m}" width="${3 * m}" height="${3 * m}" rx="${dotRx}" fill="${fg}"/>`;
  }

  // sigil emblem centered; plaque skipped when plaque="none" (overlay mode)
  if (sigilModules > 0) {
    const side = sigilModules * m;
    const pad = Math.floor(m * 1.5);
    const ps = side + pad * 2;
    const k = side / spec.vbWidth;
    const surrounds = spec.surrounds
      .map((p) => nestSvg(p.wraps, `<path d="${p.d}" fill="${sigilAccent}"/>`))
      .join("");
    const eye = nestSvg(spec.eyeWraps, `<path d="${spec.eyeD}" fill="#ffffff"/>`);
    if (!overlay) {
      s += `<rect x="${(W - ps) / 2}" y="${(W - ps) / 2}" width="${ps}" height="${ps}" rx="${Math.floor(m * 1.2)}" fill="${plaque}"/>`;
    }
    s += `<g transform="translate(${(W - side) / 2},${(W - side) / 2}) scale(${k})">${surrounds}${eye}<circle cx="${spec.pupil.cx}" cy="${spec.pupil.cy}" r="${spec.pupil.r}" fill="${pupil}"/></g>`;
  }
  s += "</svg>";
  return s;
}
