/**
 * The quest bonus marks as mini eyes — one eye per bonus point, next to the
 * button. Completion is implicit: the primary eye left of the name is the
 * single completion mark. Picking lives in the universal `MeyEyePicker`.
 */
"use client";

import { MeyEye, SHARED_VIEW_BOX, viewportForEye, type MeyGatewayElement } from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import type { MeyQuestBonusMark } from "@/lib/quests";

/** Never flood the card — past this the count rides as text. */
const BONUS_EYE_CAP = 12;

const MARK_EYE_SIZE = 22;
/** Definite frame: the eye's own `min(px, 100%)` box collapses to a sliver
 * inside shrink-to-fit rows, so the frame hands it a concrete width. */
const MARK_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, MARK_EYE_SIZE);

export function QuestMarkEye({ element }: { element: MeyGatewayElement }) {
  return (
    <span style={{ width: MARK_FRAME_WIDTH }} className="block">
      <MeyEye element={element} size={MARK_EYE_SIZE} label={GATEWAY_TAGS[element]} />
    </span>
  );
}

function bonusEyeList(marks: MeyQuestBonusMark[]): {
  eyes: MeyGatewayElement[];
  overflow: number;
} {
  const total = marks.reduce((sum, mark) => sum + Math.max(0, Math.floor(mark.points)), 0);
  const eyes = marks.flatMap((mark) =>
    Array<MeyGatewayElement>(Math.max(0, Math.floor(mark.points))).fill(mark.element),
  );
  return { eyes: eyes.slice(0, BONUS_EYE_CAP), overflow: Math.max(0, total - BONUS_EYE_CAP) };
}

export function QuestBonusChips({ marks }: { marks: MeyQuestBonusMark[] }) {
  if (!marks.length) return null;
  const { eyes, overflow } = bonusEyeList(marks);
  return (
    <span className="inline-flex flex-nowrap items-center gap-1" aria-label="Bonus marks">
      {eyes.map((element, i) => (
        <QuestMarkEye key={`${element}-${i}`} element={element} />
      ))}
      {overflow > 0 && <span className="av-kicker-tight m-0">+{overflow}</span>}
    </span>
  );
}
