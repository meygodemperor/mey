/** The deterministic camera rig — ONE source of truth shared by the
 * viewport, the /render route and the capture harness.
 * Close-up angles (round-1 redesign) judge part generation at 100%:
 * head (beard/mustache/forehead), torso (sigil/belt/device seating),
 * hand (grip). Close-up targets assume the canonical hero pose space;
 * part close-ups validate generation method, not pose. */

export type AngleName =
  | "front"
  | "side"
  | "back"
  | "three-quarter"
  | "head-closeup"
  | "torso-closeup"
  | "hand-closeup"
  /** Part-studio turntable extras (nextgen-2 T2): top-down judge view
   * and the flat-emblem verification camera (front-on, 0.9m frame). */
  | "top"
  | "flat";

export const ANGLES: AngleName[] = ["front", "side", "back", "three-quarter"];

export const CLOSEUP_ANGLES: AngleName[] = [
  "head-closeup",
  "torso-closeup",
  "hand-closeup",
];

export const ANGLE_POSITIONS: Record<AngleName, [number, number, number]> = {
  front: [0, 1.3, 4.3],
  side: [4.3, 1.3, 0],
  back: [0, 1.3, -4.3],
  "three-quarter": [3.05, 1.65, 3.05],
  "head-closeup": [0.32, 1.66, 0.66],
  "torso-closeup": [0.55, 1.38, 1.25],
  "hand-closeup": [0.3, 2.02, 0.85],
  top: [0, 4.4, 0.9],
  flat: [0, 1.25, 2.1],
};

export const ANGLE_TARGET: [number, number, number] = [0, 0.95, 0];

/** Per-angle look-at target (close-ups frame their part region). */
export const ANGLE_TARGETS: Record<AngleName, [number, number, number]> = {
  front: ANGLE_TARGET,
  side: ANGLE_TARGET,
  back: ANGLE_TARGET,
  "three-quarter": ANGLE_TARGET,
  "head-closeup": [0, 1.62, 0],
  "torso-closeup": [0, 1.2, 0],
  "hand-closeup": [-0.16, 1.9, 0],
  top: [0, 0.9, 0],
  flat: [0, 1.25, 0],
};

/**
 * Hand close-up rig from the POSED hand position (round-2): the
 * legacy fixed target assumed the hero-raise hand height, so
 * hanging-arm poses framed empty air. Camera sits front-right-above
 * the posed wrist at ~0.5m (fov 35 frames hand + gauntlet).
 */
export function handCloseupRig(
  handPos: [number, number, number],
): { position: [number, number, number]; target: [number, number, number] } {
  return {
    position: [handPos[0] + 0.3, handPos[1] + 0.16, handPos[2] + 0.44],
    target: handPos,
  };
}

export function angleFromParam(value: string | null): AngleName {
  return value === "side" ||
    value === "back" ||
    value === "three-quarter" ||
    value === "head-closeup" ||
    value === "torso-closeup" ||
    value === "hand-closeup" ||
    value === "top" ||
    value === "flat"
    ? value
    : "front";
}
