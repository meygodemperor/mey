/**
 * One day's finished board, read-only — `/citadel/[day]`. The Transcend
 * layout exactly: the grade box (openable for the score split) over the
 * mandala, painted with that day's marks. No seat handlers, so nothing is
 * editable — today stays editable only on `/transcend`.
 */
"use client";

import { useMemo, useState, type CSSProperties } from "react";
import {
  GATEWAY_UNITS,
  MeyActionButton,
  MeyCard,
  MeyEyeTag,
  MeyGateway,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { meyTranscendStore } from "@/lib/transcend";
import { MEY_SCORE_TAG_CSS_VARS, meyScoreElement, meyScoreGrade, meyQuestAwardsStore } from "@/lib/quests";
import { meyDayLabel, meyDayScore } from "@/lib/citadel";
import { calendarFromIsoDay, formatCalendarShort } from "@/lib/calendar";
import NavToolbarActions from "@/lib/nav-toolbar";

/** Fit the whole mandala inside the nav-safe part of the viewport. */
const GATEWAY_ASPECT = GATEWAY_UNITS.w / GATEWAY_UNITS.h;
const GATEWAY_WIDTH = `min(100%, calc((100dvh - var(--gateway-clear)) * ${GATEWAY_ASPECT}))`;

export default function CitadelDayStage({ day }: { day: string }) {
  // Live snapshots — `null` while the mirror loads (cold start only). After
  // the first prime, remounts serve stored rows synchronously: no defaults.
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const awards = useMeyStoreRows(meyQuestAwardsStore);
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const loading = boardRows === null || awards === null;

  const dayRows = useMemo(() => {
    if (boardRows === null) return null;
    return boardRows.filter((row) => row.day === day);
  }, [boardRows, day]);

  // The grade rides the live snapshots — board dones plus banked bonus.
  const score = useMemo(() => {
    if (dayRows === null || awards === null) return { score: 0, dones: 0, bonus: 0 };
    return meyDayScore(day, dayRows, awards);
  }, [day, dayRows, awards]);

  const doneByElement = useMemo(
    () => new Map((dayRows ?? []).map((row) => [row.element, row.status === "done"])),
    [dayRows],
  );

  // Auto-completed eyes wear black ink on the solid tag — the same
  // generalized rule as the live board (any eye, not abyss-only). This
  // replay mirrors it from the stored rows' own auto flags.
  const autoDoneElements = useMemo(
    () => new Set((dayRows ?? []).filter((row) => row.auto && row.status === "done").map((row) => row.element)),
    [dayRows],
  );

  function gatewayTags(element: MeyGatewayElement) {
    const title = GATEWAY_TAGS[element];
    if (!title) return undefined;
    // While loading, tags stay unskinned (no tag) rather than flashing ink.
    if (loading) return undefined;
    const autoDone = autoDoneElements.has(element);
    return {
      bottomTag: (
        <MeyEyeTag
          element="sun"
          variant={doneByElement.get(element) ? "solid" : "ink"}
          size="sm"
          cssVars={autoDone ? ({ "--primary-foreground": "#1a0b0b" } as CSSProperties) : undefined}
        >
          {title}
        </MeyEyeTag>
      ),
    };
  }

  return (
    <>
      {/* Back rides the V2 toolbar (the FAB rail is deprecated) — this
          read-only day has no list beside it, so Back shows everywhere. */}
      <NavToolbarActions side="left">
        <MeyActionButton element="sun" color="sun" icon="arrowLeft" label="Back" text="Back" size="sm" href="/citadel/history" />
      </NavToolbarActions>
    <div
      data-gateway-page
      className={
        "relative grid h-[100dvh] w-full place-items-center overflow-hidden px-0 pt-24 pb-28 [--gateway-clear:9rem] select-none sm:px-8 sm:pt-52 sm:pb-4 sm:[--gateway-clear:22rem]"
      }
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-24 flex flex-col items-center sm:top-44">
        {calendarFromIsoDay(day) ? (
          <span className="av-kicker-tight pointer-events-auto mb-2">
            {formatCalendarShort(calendarFromIsoDay(day)!)}
          </span>
        ) : null}
        <button
          type="button"
          aria-expanded={breakdownOpen}
          aria-label="Score breakdown"
          onClick={() => setBreakdownOpen((v) => !v)}
          className="pointer-events-auto cursor-pointer bg-transparent p-0"
          disabled={loading}
        >
          <MeyEyeTag element={meyScoreElement(score.score)} variant="solid" size="lg" cssVars={MEY_SCORE_TAG_CSS_VARS}>
            <span className="font-heading text-[3rem] leading-none font-bold text-av-paper sm:text-[3.75rem]">
              {loading ? "…" : meyScoreGrade(score.score)}
            </span>
          </MeyEyeTag>
        </button>
        {breakdownOpen && !loading && (
          <>
            <button
              type="button"
              aria-label="Close score breakdown"
              onClick={() => setBreakdownOpen(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setBreakdownOpen(false);
              }}
              className="pointer-events-auto fixed inset-0 z-40 cursor-default bg-transparent"
            />
            <MeyCard
              element="sun"
              className="pointer-events-auto relative z-[60] mt-3 w-56 text-left"
              style={{ "--card-pad": "1rem" } as CSSProperties}
            >
              <div className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="av-kicker-tight m-0">Score</span>
                  <span className="font-heading text-xl leading-none font-bold">
                    {score.score} ({meyScoreGrade(score.score)})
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
          </>
        )}
      </div>
      <MeyGateway
        fluid
        label={`${meyDayLabel(day)} — the Mey gateway, read-only`}
        tags={gatewayTags}
        style={{ width: GATEWAY_WIDTH }}
      />
    </div>
    </>
  );
}
