/** MeyEye variant registry — geometry from generated sigil paths.
 *
 * Positions are load-bearing: PUPIL rests at the generated final viewBox
 * coords (transforms baked; see tools-py tests/test_sigils_positions.py).
 * Wrapper transforms below reproduce the canonical base layer structure
 * exactly — eye and pupil never move from their mastered locations.
 */
import * as buddy from "../sigils/buddy.paths";
import * as cult from "../sigils/cult.paths";
import * as empire from "../sigils/empire.paths";
import * as foundry from "../sigils/foundry.paths";
import * as god from "../sigils/god.paths";
import * as hero from "../sigils/hero.paths";
import * as vanguard from "../sigils/vanguard.paths";

export type EyeVariant =
  | "cult"
  | "god"
  | "hero"
  | "buddy"
  | "empire"
  | "foundry"
  | "vanguard";

export interface SurroundLayer {
  d: string;
  /** full wrapper chain, outermost-first (verbatim master transforms) */
  wraps: string[];
}

export interface VariantSpec {
  variant: EyeVariant;
  viewBox: string;
  /** viewBox width in units — for px-per-unit + travel scaling */
  vbWidth: number;
  accent: string;
  /** surround mark(s), each with its own full wrapper chain */
  surrounds: SurroundLayer[];
  eyeD: string;
  /** full wrapper chain around the solid eye (master eye-layer chain) */
  eyeWraps: string[];
  /** wrapper(s) around the pupil in masters (informational; MeyEye renders
   * the pupil at final baked coords at top level instead) */
  pupilWrap: string[];
  pupil: { cx: number; cy: number; r: number };
  /** max gaze travel in viewBox units (~16% of pupil r, HeroEye ratio) */
  maxTravel: number;
}

const travel = (r: number) => Math.round(r * 0.16 * 10) / 10;

export const VARIANTS: Record<EyeVariant, VariantSpec> = {
  hero: {
    variant: "hero",
    viewBox: hero.VIEW_BOX,
    vbWidth: 1024,
    accent: "#0066ff",
    surrounds: [{ d: hero.SURROUND_D, wraps: [] }],
    eyeD: hero.EYE_D,
    eyeWraps: ["translate(-7.3,119.64554)", "translate(0,-30)"],
    pupilWrap: ["translate(-7.3,119.64554)", "translate(0,-30)"],
    pupil: { cx: hero.PUPIL.cx, cy: hero.PUPIL.cy, r: hero.PUPIL.r },
    maxTravel: travel(hero.PUPIL.r),
  },
  buddy: {
    variant: "buddy",
    viewBox: buddy.VIEW_BOX,
    vbWidth: 1024,
    accent: "#22e06a",
    surrounds: [{ d: buddy.SURROUND_D, wraps: [] }],
    eyeD: buddy.EYE_D,
    eyeWraps: ["translate(-7.3,119.64554)", "translate(0,2)"],
    pupilWrap: ["translate(-7.3,119.64554)", "translate(0,2)"],
    pupil: { cx: buddy.PUPIL.cx, cy: buddy.PUPIL.cy, r: buddy.PUPIL.r },
    maxTravel: travel(buddy.PUPIL.r),
  },
  cult: {
    variant: "cult",
    viewBox: cult.VIEW_BOX,
    vbWidth: 200.56923,
    accent: "#FFE600",
    surrounds: [
      {
        d: cult.SURROUND_D,
        wraps: ["translate(-341.95552,-53.816747)", "translate(15.212189,33.321951)"],
      },
    ],
    eyeD: cult.EYE_D,
    eyeWraps: ["translate(-341.95552,-53.816747)"],
    pupilWrap: [],
    pupil: { cx: cult.PUPIL.cx, cy: cult.PUPIL.cy, r: cult.PUPIL.r },
    maxTravel: travel(cult.PUPIL.r),
  },
  god: {
    variant: "god",
    viewBox: god.VIEW_BOX,
    vbWidth: 200.56923,
    accent: "#ff0606",
    surrounds: [
      {
        d: god.SURROUND_D,
        wraps: ["translate(-341.95552,-53.816747)", "translate(15.212189,33.321951)"],
      },
      {
        d: god.SURROUND2_D,
        wraps: ["translate(-341.95552,-53.816747)", "matrix(1,0,0,-1,15.212195,311.16649)"],
      },
    ],
    eyeD: god.EYE_D,
    eyeWraps: ["translate(-341.95552,-53.816747)"],
    pupilWrap: [],
    pupil: { cx: god.PUPIL.cx, cy: god.PUPIL.cy, r: god.PUPIL.r },
    maxTravel: travel(god.PUPIL.r),
  },
  empire: {
    variant: "empire",
    viewBox: empire.VIEW_BOX,
    vbWidth: 1024,
    accent: "#44ffff",
    surrounds: [{ d: empire.SURROUND_D, wraps: [] }],
    eyeD: empire.EYE_D,
    eyeWraps: [
      "translate(-7.3000013,12.299998)",
      "matrix(0.99441798,0,0,0.99441798,2.8987443,-10.595847)",
    ],
    pupilWrap: [],
    pupil: { cx: empire.PUPIL.cx, cy: empire.PUPIL.cy, r: empire.PUPIL.r },
    maxTravel: travel(empire.PUPIL.r),
  },
  foundry: {
    variant: "foundry",
    viewBox: foundry.VIEW_BOX,
    vbWidth: 1024,
    accent: "#cc00ff",
    surrounds: [{ d: foundry.SURROUND_D, wraps: [] }],
    eyeD: foundry.EYE_D,
    eyeWraps: [
      "translate(-7.3,12.3)",
      "matrix(0.99441798,0,0,0.99441798,2.8987443,-10.595847)",
    ],
    pupilWrap: [],
    pupil: { cx: foundry.PUPIL.cx, cy: foundry.PUPIL.cy, r: foundry.PUPIL.r },
    maxTravel: travel(foundry.PUPIL.r),
  },
  vanguard: {
    variant: "vanguard",
    viewBox: vanguard.VIEW_BOX,
    vbWidth: 1024,
    accent: "#ff0066",
    surrounds: [{ d: vanguard.SURROUND_D, wraps: [] }],
    eyeD: vanguard.EYE_D,
    eyeWraps: [
      "translate(-7.3000013,12.299998)",
      "matrix(0.99441798,0,0,0.99441798,2.8987443,43.404153)",
    ],
    pupilWrap: [],
    pupil: { cx: vanguard.PUPIL.cx, cy: vanguard.PUPIL.cy, r: vanguard.PUPIL.r },
    maxTravel: travel(vanguard.PUPIL.r),
  },
};
