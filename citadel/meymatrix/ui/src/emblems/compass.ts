/** compass emblem surround — hand-authored compass rose behind the
 * shared eye: a hairline double ring the eye breaks at its tips, four
 * long cardinal points (N/E/S/W kites reaching past the ring), and four
 * shorter diagonal points between them. The eye sits at the rose centre
 * like the pivot of the needle. Geometry only; the accent lives in
 * elements.ts. Ring hole uses reversed winding (nonzero fill). */
export const SHAPE_D = "M -108 0 a108 108 0 1 1 216 0 a108 108 0 1 1 -216 0 M -96 0 a96 96 0 1 0 192 0 a96 96 0 1 0 -192 0 M -24 -88 L 24 -88 L 0 -198 Z M -24 88 L 24 88 L 0 198 Z M 88 -24 L 88 24 L 198 0 Z M -88 -24 L -88 24 L -198 0 Z M 48 -76 L 76 -48 L 126 -126 Z M 76 48 L 48 76 L 126 126 Z M -76 -48 L -48 -76 L -126 -126 Z M -48 76 L -76 48 L -126 126 Z" as const;
export const VIEW_BOX = "-225.649 -304.682 451.298 609.363" as const;
export const TIGHT_VIEW_BOX = "-204 -204 408 408" as const;
