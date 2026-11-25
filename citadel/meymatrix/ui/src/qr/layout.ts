/** QR matrix layout — wraps the `qrcode` npm lib (EC-H, quiet zone 4).
 * Rendering lives in `render.ts` / `MeyQR.tsx`. */
import QRCode from "qrcode";

export interface QrLayout {
  size: number;
  quiet: number;
  total: number;
  /** Dark module coords (finders + keep-out already excluded). */
  cells: Array<[number, number]>;
  /** Center keep-out side in modules (0 = none). */
  keep: number;
  r0: number;
  r1: number;
}

export const QR_QUIET_ZONE = 4;

/** Extra plaque padding, in modules, drawn around the freed center (1.5m
 * each side) — must match `render.ts` so the live-eye overlay aligns. */
export const QR_PLAQUE_PAD_MODULES = 3;

export function qrLayout(url: string, sigilModules = 11): QrLayout {
  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const size = qr.modules.size;
  const half = sigilModules / 2;
  const center = size / 2;
  const r0 = Math.floor(center - half);
  const r1 = Math.ceil(center + half);
  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!qr.modules.get(r, c)) continue;
      if (inFinder(r, c)) continue;
      if (sigilModules > 0 && r >= r0 && r < r1 && c >= r0 && c < r1) continue;
      cells.push([r, c]);
    }
  }
  return {
    size,
    quiet: QR_QUIET_ZONE,
    total: size + QR_QUIET_ZONE * 2,
    cells,
    keep: sigilModules,
    r0,
    r1,
  };
}

/** The center plaque's side as a fraction of the whole QR (quiet zone
 * included) — used to size the live-eye overlay in `MeyQR`. */
export function qrPlaqueFraction(url: string, sigilModules = 11): number {
  const L = qrLayout(url, sigilModules);
  return (sigilModules + QR_PLAQUE_PAD_MODULES) / L.total;
}

/** Finder-pattern origin in modules. `fr`/`fc` are 0 or -1 (0 = near edge,
 * -1 = far edge): top-left (0,0), top-right (0,-1), bottom-left (-1,0). */
export function finderOrigin(fr: number, fc: number, size: number): [number, number] {
  const r = fr === -1 ? size - 7 : 0;
  const c = fc === -1 ? size - 7 : 0;
  return [r, c];
}
