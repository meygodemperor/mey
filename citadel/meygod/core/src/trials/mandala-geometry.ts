/**
 * MeyMandala circle geometry — the single owner.
 *
 * The container is a square. All units are fractions of container width
 * (percent/100), so the whole composition scales as one.
 */

export type MandalaSlotId = "sky" | "fire" | "air" | "water" | "earth" | "abyss";

/** Composition center (fraction of container). */
export const MANDALA_CENTER = { x: 0.5, y: 0.5 } as const;

/** Orbit radius as a fraction of container width — the 60% points. */
export const ORBIT_R = 0.3;

/** MeySigil width as a fraction of container width. */
export const NODE_SIZE = 0.16;

/** Center bump — MeyGOD rides a touch larger than the six satellites. */
export const CENTER_BUMP = 1.25;

/** Hexagram vertices, degrees, y-down screen coords. Up-triangle apex =
 * sky, down-triangle apex = abyss, shoulders split fire/air (top) and
 * earth/water (bottom). */
export const SLOT_ANGLES: Record<MandalaSlotId, number> = {
  sky: -90,
  air: -30,
  water: 30,
  abyss: 90,
  earth: 150,
  fire: 210,
};

/** Absolute % position for a slot (pair with translate(-50%,-50%)). */
export function slotPos(id: MandalaSlotId): { left: string; top: string } {
  const a = (SLOT_ANGLES[id] * Math.PI) / 180;
  return {
    left: `${(MANDALA_CENTER.x + ORBIT_R * Math.cos(a)) * 100}%`,
    top: `${(MANDALA_CENTER.y + ORBIT_R * Math.sin(a)) * 100}%`,
  };
}

/** Rite slugs — /trials/<slug> focuses that rite. */
export const SLOT_SLUGS: Record<MandalaSlotId | "sun", string> = {
  sky: "transcend",
  fire: "exercise",
  air: "meditation",
  water: "reading",
  earth: "labor",
  abyss: "failure",
  sun: "power",
};

export const SLUG_SLOTS = Object.fromEntries(
  Object.entries(SLOT_SLUGS).map(([slot, slug]) => [slug, slot as MandalaSlotId | "sun"]),
) as Record<string, MandalaSlotId | "sun">;
