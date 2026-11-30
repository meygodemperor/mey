/**
 * A card-size gateway eye — the citadel's miniature mark. Same frame
 * treatment as the quest mark chips: a concrete-width span so the eye never
 * collapses inside shrink-to-fit rows.
 */
"use client";

import { MeyEye, SHARED_VIEW_BOX, viewportForEye, type MeyGatewayElement } from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";

const MARK_EYE_SIZE = 22;
const MARK_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, MARK_EYE_SIZE);

export default function DayMarkEye({ element }: { element: MeyGatewayElement }) {
  return (
    <span style={{ width: MARK_FRAME_WIDTH }} className="block">
      <MeyEye element={element} size={MARK_EYE_SIZE} label={GATEWAY_TAGS[element]} />
    </span>
  );
}
