/**
 * The Vigil layout math.
 *
 * Every box on the countdown screen is derived from one scale variable S
 * (the sigil box width, in px). All other boxes — the title block, the
 * countdown, the tagline — are bounding boxes expressed as fixed fractions
 * of S, positioned with fixed overlap offsets (the title rises INTO the
 * sigil box by TITLE_OVERLAP). Because every dimension is a linear function
 * of S, one solve against the viewport makes the composition identical on
 * every resolution, and the runtime measurement pass converges exactly.
 */

/** Sigil artwork bounds in world units (buildSigilShapes(4) normalizes the
 * longest span to 4). The hexagram is taller than it is wide.
 * Verified by tests/layout.test.ts against buildSigilShapes. */
export const SIGIL_BOUNDS = {
  width: 3.387169,
  height: 4,
  aspect: 3.387169 / 4, // width / height — kept exact by construction
} as const;

/** Sigil box height per unit of box width (S). */
export const SIGIL_BOX_H = SIGIL_BOUNDS.height / SIGIL_BOUNDS.width;

/** Fraction of the canvas frame height the 3D sigil fills (camera fit).
 * 0.92 leaves room for the coin's front-face perspective growth while
 * spinning (z extent ±0.315) plus the Float bob (±0.06). */
export const FILL = 0.92;

// --- Overlap boxes (all fractions of S unless noted) ---------------------

/** How far the title block rises into the sigil box, as a fraction of the
 * sigil box height. The single knob for sigil/title spacing. */
export const TITLE_OVERLAP = 0.24;

/** "MEY GOD" font size. */
export const TITLE_FONT = 0.155;
/** "FESTIVAL" font size. */
export const FESTIVAL_FONT = 0.09;
/** Negative margin lifting FESTIVAL toward MEY GOD. */
export const FESTIVAL_LIFT = 0.015;
/** Line height used by title text (kept explicit so math is exact). */
export const TITLE_LINE = 1.05;

/** Gap between title block bottom and countdown top. */
export const GAP_TITLE_CD = 0.05;

/** Countdown digit font size. */
export const CD_FONT = 0.135;
/** Countdown label font size. */
export const CD_LABEL_FONT = 0.026;
/** Gap between a digit and its label. */
export const CD_LABEL_GAP = 0.012;
/** Minimum cell width (keeps seconds from jittering). */
export const CD_MIN_W = 0.24;
/** Gap between countdown cells. */
export const CD_GAP = 0.03;

/** Gap between countdown bottom and tagline top. */
export const GAP_CD_TAG = 0.05;

/** Tagline font size. */
export const TAG_FONT = 0.035;
/** Day label font size. */
export const DAY_FONT = 0.028;
/** Gap between tagline and day label. */
export const TAG_GAP = 0.012;
/** Line height for tagline/day label. */
export const TAG_LINE = 1.3;

/** Fraction of viewport width the composition may use. */
export const SIDE_PAD = 0.88;
/** Fraction of viewport height the composition may use (slack for the
 * vigil-drift burn-in orbit and the measurement pass). */
export const V_PAD = 0.98;

/**
 * Estimated total stack height per unit S. Real fonts render taller than
 * bare font-size math, so this is calibrated against measured DOM (1.58).
 * It only seeds the first paint; the runtime measure-and-correct pass
 * converges to an exact fit regardless of font metrics.
 */
export const STACK_PER_S = 1.58;

/** Solve the sigil box width S (px) for a viewport of vw × vh px. */
export function solveScale(vw: number, vh: number): number {
  return Math.min(SIDE_PAD * vw, (V_PAD * vh) / STACK_PER_S);
}

/** Perspective camera distance so the sigil fills FILL of the frame height. */
export function cameraFitZ(fovDeg = 36): number {
  const halfHeight = SIGIL_BOUNDS.height / 2;
  return halfHeight / FILL / Math.tan((fovDeg / 2) * (Math.PI / 180));
}

/** Full px layout for a given solved S. */
export function vigilLayout(S: number) {
  const boxH = S * SIGIL_BOX_H;
  return {
    /** Sigil canvas box. */
    sigilBox: { width: S, height: boxH },
    /** Title block top rises this far into the sigil box (px). */
    titleOverlap: boxH * TITLE_OVERLAP,
    titleFont: S * TITLE_FONT,
    festivalFont: S * FESTIVAL_FONT,
    festivalLift: S * FESTIVAL_LIFT,
    gapTitleCd: S * GAP_TITLE_CD,
    cdFont: S * CD_FONT,
    cdLabelFont: S * CD_LABEL_FONT,
    cdLabelGap: S * CD_LABEL_GAP,
    cdMinWidth: S * CD_MIN_W,
    cdGap: S * CD_GAP,
    gapCdTag: S * GAP_CD_TAG,
    tagFont: S * TAG_FONT,
    dayFont: S * DAY_FONT,
    tagGap: S * TAG_GAP,
    /** Proportional glow halo diameter. */
    halo: boxH * 1.35,
  };
}
