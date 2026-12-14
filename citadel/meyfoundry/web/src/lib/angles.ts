/** The deterministic camera rig — ONE source of truth shared by the
 * viewport, the /render route and the capture harness. */

export type AngleName = "front" | "side" | "back" | "three-quarter";

export const ANGLES: AngleName[] = ["front", "side", "back", "three-quarter"];

export const ANGLE_POSITIONS: Record<AngleName, [number, number, number]> = {
  front: [0, 1.3, 4.3],
  side: [4.3, 1.3, 0],
  back: [0, 1.3, -4.3],
  "three-quarter": [3.05, 1.65, 3.05],
};

export const ANGLE_TARGET: [number, number, number] = [0, 0.95, 0];

export function angleFromParam(value: string | null): AngleName {
  return value === "side" || value === "back" || value === "three-quarter"
    ? value
    : "front";
}
