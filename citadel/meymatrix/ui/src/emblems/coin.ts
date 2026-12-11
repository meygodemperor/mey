/** coin emblem surround — hand-authored struck coin, from scratch: one
 * plain solid circle, only just bigger than the shared eye it carries
 * (eye spans x -111..111, so the coin is r126), a thin groove ring just
 * inside the rim separating rim from face, and the eye struck in the
 * middle on top. A coin is a circle. Arc endpoints are absolute
 * coordinates (a relative-endpoint draft auto-scaled into an off-centre
 * disc). Geometry only; the struck-gold accent lives in elements.ts. */
export const SHAPE_D = "M -126 0 A 126 126 0 1 0 126 0 A 126 126 0 1 0 -126 0 Z M -117 0 A 117 117 0 1 1 117 0 A 117 117 0 1 1 -117 0 Z M -114 0 A 114 114 0 1 0 114 0 A 114 114 0 1 0 -114 0 Z" as const;
export const VIEW_BOX = "-225.649 -304.682 451.298 609.363" as const;
export const TIGHT_VIEW_BOX = "-132 -132 264 264" as const;
