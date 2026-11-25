/** QR matrix layout — wraps the `qrcode` npm lib (parity with MeyGod
 * tools: EC-H, quiet zone 4). Rendering lives in render.ts / MeyQR.tsx. */
import QRCode from "qrcode";

export interface QrLayout {
  size: number;
  quiet: number;
  total: number;
  /** dark module coords (finders + keep-out already excluded) */
  cells: Array<[number, number]>;
  /** center keep-out side in modules (0 = none) */
  keep: number;
  r0: number;
  r1: number;
}

export const QR_QUIET_ZONE = 4;

export function qrLayout(url: string, sigilModules = 11): QrLayout {
  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const size = qr.modules.size;
  const half = sigilModules / 2;
  const center = size / 2;
  const r0 = Math.floor(center - half);
  const r1 = Math.ceil(center + half);
  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) ||
    (r < 7 && c >= size - 7) ||
    (r >= size - 7 && c < 7);
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!qr.modules.get(r, c)) continue;
      if (inFinder(r, c)) continue;
      if (sigilModules > 0 && r >= r0 && r < r1 && c >= r0 && c < r1) continue;
      cells.push([r, c]);
    }
  }
  return { size, quiet: QR_QUIET_ZONE, total: size + QR_QUIET_ZONE * 2, cells, keep: sigilModules, r0, r1 };
}

export const QR_FINDERS: Array<[number, number]> = [
  [0, 0],
  [0, -1], // top-right: col computed as size-7 at render
  [-1, 0], // bottom-left: row computed as size-7 at render
];

export function finderOrigin(fr: number, fc: number, size: number): [number, number] {
  return [fr < 0 ? size - 7 : fr, fc < 0 ? size - 7 : fc];
}
