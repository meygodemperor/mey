/**
 * Recipe palette roles (Phase C.6) — per-recipe palette roles with
 * the adjacent-layer contrast rule: neighbouring layers must differ
 * in value or hue enough to read independently (production costume
 * doctrine). Pure colour math, no React/DOM.
 */

export interface PaletteRoles {
  primary: string;
  secondary: string;
  accent: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v = parseInt(
    h.length === 3 ? h.split("").map((c) => c + c).join("") : h,
    16,
  );
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** WCAG relative luminance of a hex colour. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio (1..21) between two hex colours. */
export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function fromHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * Ensure `fg` reads against `bg` (adjacent layers): if the contrast
 * ratio is below `minRatio`, step fg lightness away from bg (darker
 * on light bg, lighter on dark bg) in 5% steps until it passes.
 * Already-contrasting pairs return unchanged (no visual delta).
 */
export function ensureContrast(fg: string, bg: string, minRatio = 1.35): string {
  if (contrastRatio(fg, bg) >= minRatio) return fg;
  const [h, s, l] = toHsl(fg);
  const dir = luminance(bg) > 0.35 ? -1 : 1;
  let cur = l;
  for (let step = 0; step < 16; step++) {
    cur += dir * 0.05;
    if (cur < 0.02 || cur > 0.98) break;
    const candidate = fromHsl(h, s, cur);
    if (contrastRatio(candidate, bg) >= minRatio) return candidate;
  }
  return fromHsl(h, s, Math.max(0.02, Math.min(0.98, cur)));
}

/** Palette roles for a recipe colourway with the contrast rule applied
 * between adjacent roles (secondary against primary, accent against
 * secondary). */
export function paletteRolesFor(colorway: PaletteRoles): PaletteRoles {
  const secondary = ensureContrast(colorway.secondary, colorway.primary);
  const accent = ensureContrast(colorway.accent, secondary);
  return { primary: colorway.primary, secondary, accent };
}
