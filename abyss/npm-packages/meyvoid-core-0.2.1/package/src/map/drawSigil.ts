/** Canvas sigil painter — draws any locked variant via Path2D. */
import { VARIANTS, type EyeVariant } from "../eye/variants";

export interface DrawSigilOpts {
  accent?: string;
  eye?: string;
  pupil?: string;
}

type Ctx2D = {
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  transform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  fillStyle: string | CanvasGradient | CanvasPattern;
  fill(path: Path2D): void;
  fill(): void;
  beginPath(): void;
  arc(x: number, y: number, r: number, s: number, e: number): void;
};

function applyTransform(ctx: Ctx2D, tr: string): void {
  const t = tr.match(/translate\(\s*([-\d.e]+)[,\s]+([-\d.e]+)\s*\)/);
  if (t) {
    ctx.translate(parseFloat(t[1]), parseFloat(t[2]));
    return;
  }
  const m = tr.match(
    /matrix\(\s*([-\d.e]+)[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)\s*\)/,
  );
  if (m) {
    ctx.transform(
      parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]),
      parseFloat(m[4]), parseFloat(m[5]), parseFloat(m[6]),
    );
  }
}

/** Draws the variant centered on (cx, cy) with total width w.
 * Path2DImpl defaults to the global (browser); Node scripts pass the
 * implementation from @napi-rs/canvas. */
export function drawSigil(
  ctx: Ctx2D,
  variant: EyeVariant,
  cx: number,
  cy: number,
  w: number,
  opts: DrawSigilOpts = {},
  Path2DImpl: new (d: string) => Path2D = Path2D,
): void {
  const spec = VARIANTS[variant];
  const parts = spec.viewBox.split(" ");
  const vbW = parseFloat(parts[2]);
  const vbH = parseFloat(parts[3]);
  const k = w / vbW;
  const hh = vbH * k;
  ctx.save();
  ctx.translate(cx - w / 2, cy - hh / 2);
  ctx.scale(k, k);
  const accent = opts.accent ?? spec.accent;
  for (const s of spec.surrounds) {
    ctx.save();
    for (const t of s.wraps) applyTransform(ctx, t);
    ctx.fillStyle = accent;
    ctx.fill(new Path2DImpl(s.d));
    ctx.restore();
  }
  ctx.save();
  for (const t of spec.eyeWraps) applyTransform(ctx, t);
  ctx.fillStyle = opts.eye ?? "#ffffff";
  ctx.fill(new Path2DImpl(spec.eyeD));
  ctx.restore();
  ctx.fillStyle = opts.pupil ?? "#030d07";
  ctx.beginPath();
  ctx.arc(spec.pupil.cx, spec.pupil.cy, spec.pupil.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
