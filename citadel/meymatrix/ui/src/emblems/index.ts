import type { MeyCoreElement } from "../elements";
import { elementMeta } from "../elements";
import { EYE_D, PUPIL } from "./eye";
import { SHAPE_D as fireShape, VIEW_BOX as fireBox } from "./fire";
import { SHAPE_D as earthShape, VIEW_BOX as earthBox } from "./earth";
import { SHAPE_D as waterShape, VIEW_BOX as waterBox } from "./water";
import { SHAPE_D as airShape, VIEW_BOX as airBox } from "./air";
import { SHAPE_D as sunShape, VIEW_BOX as sunBox } from "./sun";
import { SHAPE_D as abyssShape, VIEW_BOX as abyssBox } from "./abyss";
import { SHAPE_D as skyShape, VIEW_BOX as skyBox } from "./sky";
import { SHAPE_D as shadowShape, VIEW_BOX as shadowBox } from "./shadow";
import { SHAPE_D as crossShape, VIEW_BOX as crossBox } from "./cross";
import { SHAPE_D as lightningShape, VIEW_BOX as lightningBox } from "./lightning";
import { SHAPE_D as treeShape, VIEW_BOX as treeBox } from "./tree";
import { SHAPE_D as wheelShape, VIEW_BOX as wheelBox } from "./wheel";

/** One element's full emblem geometry. Accent resolves from elements.ts. */
export interface MeyEmblemSpec {
  element: MeyCoreElement;
  /** Tight origin-centered viewBox ("x y w h"). */
  viewBox: string;
  accent: string;
  shape: string;
  eye: string;
  pupil: { cx: number; cy: number; r: number };
}

function spec(element: MeyCoreElement, shape: string, viewBox: string): MeyEmblemSpec {
  return {
    element,
    viewBox,
    accent: elementMeta(element).accent,
    shape,
    eye: EYE_D,
    pupil: { ...PUPIL },
  };
}

export const EMBLEMS: Record<MeyCoreElement, MeyEmblemSpec> = {
  fire: spec("fire", fireShape, fireBox),
  earth: spec("earth", earthShape, earthBox),
  water: spec("water", waterShape, waterBox),
  air: spec("air", airShape, airBox),
  sun: spec("sun", sunShape, sunBox),
  abyss: spec("abyss", abyssShape, abyssBox),
  sky: spec("sky", skyShape, skyBox),
  shadow: spec("shadow", shadowShape, shadowBox),
  cross: spec("cross", crossShape, crossBox),
  lightning: spec("lightning", lightningShape, lightningBox),
  tree: spec("tree", treeShape, treeBox),
  wheel: spec("wheel", wheelShape, wheelBox),
};

export function emblemSpec(element: MeyCoreElement): MeyEmblemSpec {
  return EMBLEMS[element];
}

/** Width of the eye in its spec units — identical for all twelve. */
export const EMBLEM_EYE_WIDTH = 222;

/** Viewport width so the eye renders at `eyePx` wide. Height follows aspect. */
export function viewportForEye(viewBox: string, eyePx: number): number {
  const vbw = viewBox.split(" ").map(Number)[2];
  return (eyePx * vbw) / EMBLEM_EYE_WIDTH;
}
