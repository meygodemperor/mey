import type { MeyCoreElement } from "../elements";
import { elementMeta } from "../elements";
import { EYE_D, PUPIL } from "./eye";
import { SHAPE_D as fireShape, VIEW_BOX as fireBox, TIGHT_VIEW_BOX as fireTight } from "./fire";
import { SHAPE_D as earthShape, VIEW_BOX as earthBox, TIGHT_VIEW_BOX as earthTight } from "./earth";
import { SHAPE_D as waterShape, VIEW_BOX as waterBox, TIGHT_VIEW_BOX as waterTight } from "./water";
import { SHAPE_D as airShape, VIEW_BOX as airBox, TIGHT_VIEW_BOX as airTight } from "./air";
import { SHAPE_D as sunShape, VIEW_BOX as sunBox, TIGHT_VIEW_BOX as sunTight } from "./sun";
import { SHAPE_D as abyssShape, VIEW_BOX as abyssBox, TIGHT_VIEW_BOX as abyssTight } from "./abyss";
import { SHAPE_D as skyShape, VIEW_BOX as skyBox, TIGHT_VIEW_BOX as skyTight } from "./sky";
import { SHAPE_D as shadowShape, VIEW_BOX as shadowBox, TIGHT_VIEW_BOX as shadowTight } from "./shadow";
import { SHAPE_D as crossShape, VIEW_BOX as crossBox, TIGHT_VIEW_BOX as crossTight } from "./cross";
import { SHAPE_D as lightningShape, VIEW_BOX as lightningBox, TIGHT_VIEW_BOX as lightningTight } from "./lightning";
import { SHAPE_D as treeShape, VIEW_BOX as treeBox, TIGHT_VIEW_BOX as treeTight } from "./tree";
import { SHAPE_D as wheelShape, VIEW_BOX as wheelBox, TIGHT_VIEW_BOX as wheelTight } from "./wheel";
import { SHAPE_D as styleShape, VIEW_BOX as styleBox, TIGHT_VIEW_BOX as styleTight, PARTS as styleParts } from "./style";
import { SHAPE_D as deltaShape, VIEW_BOX as deltaBox, TIGHT_VIEW_BOX as deltaTight } from "./delta";
import { SHAPE_D as haloShape, VIEW_BOX as haloBox, TIGHT_VIEW_BOX as haloTight } from "./halo";
import { SHAPE_D as emberShape, VIEW_BOX as emberBox, TIGHT_VIEW_BOX as emberTight } from "./ember";
import { SHAPE_D as quillShape, VIEW_BOX as quillBox, TIGHT_VIEW_BOX as quillTight } from "./quill";
import { SHAPE_D as burstShape, VIEW_BOX as burstBox, TIGHT_VIEW_BOX as burstTight } from "./burst";
import { SHAPE_D as orbitShape, VIEW_BOX as orbitBox, TIGHT_VIEW_BOX as orbitTight } from "./orbit";

/** A named piece of an element's surround, so a brand can colour it separately
 * (e.g. KlipperKiller's purple scissors + red comb). Geometry only — the fill
 * arrives via `MeyEye`'s `partFills`. */
export interface MeyEyePart {
  name: string;
  d: string;
}

/** One element's full emblem geometry. Accent resolves from elements.ts. */
export interface MeyEmblemSpec {
  element: MeyCoreElement;
  /** Shared origin-centered viewBox ("x y w h") — every eye renders at the
   * same size in the same frame; only the surround changes. */
  viewBox: string;
  /** This element's own tight, asymmetric bbox (shape + eye) — for hero and
   * standalone use, so a small surround carries no empty canvas margin. */
  tightViewBox: string;
  accent: string;
  shape: string;
  /** Optional named surround pieces. When present, `MeyEye` draws these
   * instead of the single `shape`; the gap under the eye is covered by the
   * eye itself. */
  parts?: readonly MeyEyePart[];
  eye: string;
  pupil: { cx: number; cy: number; r: number };
}

function spec(
  element: MeyCoreElement,
  shape: string,
  viewBox: string,
  tightViewBox: string,
  parts?: readonly MeyEyePart[],
): MeyEmblemSpec {
  return {
    element,
    viewBox,
    tightViewBox,
    accent: elementMeta(element).accent,
    shape,
    ...(parts ? { parts } : {}),
    eye: EYE_D,
    pupil: { ...PUPIL },
  };
}

export const EMBLEMS: Record<MeyCoreElement, MeyEmblemSpec> = {
  fire: spec("fire", fireShape, fireBox, fireTight),
  earth: spec("earth", earthShape, earthBox, earthTight),
  water: spec("water", waterShape, waterBox, waterTight),
  air: spec("air", airShape, airBox, airTight),
  sun: spec("sun", sunShape, sunBox, sunTight),
  abyss: spec("abyss", abyssShape, abyssBox, abyssTight),
  sky: spec("sky", skyShape, skyBox, skyTight),
  shadow: spec("shadow", shadowShape, shadowBox, shadowTight),
  cross: spec("cross", crossShape, crossBox, crossTight),
  lightning: spec("lightning", lightningShape, lightningBox, lightningTight),
  tree: spec("tree", treeShape, treeBox, treeTight),
  wheel: spec("wheel", wheelShape, wheelBox, wheelTight),
  style: spec("style", styleShape, styleBox, styleTight, styleParts),
  delta: spec("delta", deltaShape, deltaBox, deltaTight),
  halo: spec("halo", haloShape, haloBox, haloTight),  ember: spec("ember", emberShape, emberBox, emberTight),  quill: spec("quill", quillShape, quillBox, quillTight),  burst: spec("burst", burstShape, burstBox, burstTight),
  orbit: spec("orbit", orbitShape, orbitBox, orbitTight),
};

export function emblemSpec(element: MeyCoreElement): MeyEmblemSpec {
  return EMBLEMS[element];
}

/** Width of the eye in its spec units — identical for all elements. */
export const EMBLEM_EYE_WIDTH = 222;

/** The shared spec frame every element is drawn on. */
export const SHARED_VIEW_BOX = EMBLEMS.air.viewBox;

/** Viewport width so the eye renders at `eyePx` wide. Height follows aspect. */
export function viewportForEye(viewBox: string, eyePx: number): number {
  const vbw = viewBox.split(" ").map(Number)[2];
  return (eyePx * vbw) / EMBLEM_EYE_WIDTH;
}
