/**
 * One day's finished board, read-only — `/citadel/[day]`. The date, the
 * grade with its score split, the mandala painted with that day's marks
 * (no seat handlers, so nothing is editable — today stays editable only on
 * `/transcend`), then the day's kept notes.
 */
"use client";

import type { CSSProperties } from "react";
import {
  GATEWAY_ORDER,
  MeyButton,
  MeyCard,
  MeyEyeTag,
  MeyGateway,
  MeySkeleton,
  MeySkeletonText,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { meyTranscendStore, type MeyTranscendRow } from "@/lib/transcend";
import { meyScoreElement, meyScoreGrade, meyQuestAwardsStore } from "@/lib/quests";
import { meyDayLabel, meyDayScore } from "@/lib/citadel";
import DayMarkEye from "./DayMarkEye";

export default function CitadelDayStage({ day }: { day: string }) {
  // Live snapshots — `null` while the mirror loads (cold start only).
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const awards = useMeyStoreRows(meyQuestAwardsStore);

  if (boardRows === null || awards === null) {
    return (
      <section className="av-section">
        <div className="av-container grid justify-items-center gap-6">
          <MeySkeleton element="sun" width={222} height={222} circle />
          <div className="grid w-full max-w-md gap-1.5">
            <MeySkeletonText element="sun" lines={3} />
          </div>
        </div>
      </section>
    );
  }

  const label = meyDayLabel(day);
  const score = meyDayScore(day, boardRows, awards);
  const grade = meyScoreGrade(score.score);
  const dayRows: MeyTranscendRow[] = boardRows.filter((row) => row.day === day);
  const doneByElement = new Map(dayRows.map((row) => [row.element, row.status === "done"]));
  const noteRows = GATEWAY_ORDER.flatMap((element) =>
    dayRows.filter((row) => row.element === element && row.note.trim() !== ""),
  );

  function gatewayTags(element: MeyGatewayElement) {
    const title = GATEWAY_TAGS[element];
    if (!title) return undefined;
    return {
      bottomTag: (
        <MeyEyeTag element="sun" variant={doneByElement.get(element) ? "solid" : "ink"} size="sm">
          {title}
        </MeyEyeTag>
      ),
    };
  }

  return (
    <section className="av-section">
      <div className="av-container grid justify-items-center gap-6">
        <div>
          <p className="av-kicker">The citadel</p>
          <h1 className="av-h1">{label}</h1>
        </div>

        <MeyEyeTag element={meyScoreElement(score.score)} variant="solid" size="lg">
          <span className="font-heading text-[3.5rem] leading-none font-bold text-av-paper sm:text-[4.5rem]">
            {grade}
          </span>
        </MeyEyeTag>

        <MeyCard
          element="sun"
          className="w-full max-w-xs text-left"
          style={{ "--card-pad": "1rem" } as CSSProperties}
        >
          <div className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="av-kicker-tight m-0">Score</span>
              <span className="font-heading text-xl leading-none font-bold">
                {score.score} ({grade})
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="av-kicker-tight m-0">Completion</span>
              <span className="font-heading text-xl leading-none font-bold">{score.dones}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="av-kicker-tight m-0">Bonus</span>
              <span className="font-heading text-xl leading-none font-bold">+{score.bonus}</span>
            </div>
          </div>
        </MeyCard>

        <MeyGateway
          fluid
          label={`Transcend — ${label}, read-only`}
          tags={gatewayTags}
          style={{ width: "min(100%, 26rem)" }}
        />

        <div className="grid w-full max-w-md gap-4 text-left">
          <p className="av-kicker-tight">Notes</p>
          {noteRows.length === 0 ? (
            <p className="av-body">No notes kept on this day.</p>
          ) : (
            noteRows.map((row) => (
              <MeyCard
                key={row.id}
                element="sun"
                className="w-full"
                style={{ "--card-pad": "0.85rem" } as CSSProperties}
              >
                <div className="grid gap-1.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="block shrink-0">
                      <DayMarkEye element={row.element as MeyGatewayElement} />
                    </span>
                    <h3 className="font-heading min-w-0 flex-1 truncate text-base leading-tight font-bold">
                      {GATEWAY_TAGS[row.element as MeyGatewayElement] ?? row.element}
                    </h3>
                    {row.status !== "done" && (
                      <MeyEyeTag element="sun" variant="outline" size="sm" className="shrink-0">
                        Unmarked
                      </MeyEyeTag>
                    )}
                  </div>
                  <p className="av-body m-0">{row.note}</p>
                </div>
              </MeyCard>
            ))
          )}
        </div>

        <MeyButton element="sun" variant="ghost" href="/citadel">
          Back to the citadel
        </MeyButton>
      </div>
    </section>
  );
}
