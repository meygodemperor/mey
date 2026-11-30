/**
 * The citadel stage — the board's last 111 days. On top, a GitHub-style
 * heatmap: one row per gateway element (glyph heads), one column per day,
 * accent-filled where the eye was done that day. Below, one card per day —
 * its done eyes and its letter grade — each linking to the day's frozen
 * board at `/citadel/[day]`.
 *
 * Everything reads the two live mirrors (board + quest awards), so stored
 * rows paint on first render and realtime keeps the window current. The
 * heatmap is pure visualization; only the day cards navigate.
 */
"use client";

import Link from "next/link";
import { useEffect, useMemo, type CSSProperties } from "react";
import {
  GATEWAY_ORDER,
  MeyCard,
  MeyEyeTag,
  MeyGlyph,
  MeySkeletonText,
} from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { meyToday } from "@/lib/transcend";
import { meyTranscendStore, subscribeMeyTranscendToday, type MeyTranscendRow } from "@/lib/transcend";
import DayMarkEye from "./DayMarkEye";
import {
  meyScoreElement,
  meyScoreGrade,
  meyQuestAwardsStore,
  type MeyQuestAwardRow,
} from "@/lib/quests";
import {
  CITADEL_WINDOW_DAYS,
  citadelDaysNewestFirst,
  citadelWindowDays,
  meyDayCardLabel,
  meyDayDoneElements,
  meyDayLabel,
  meyDayMonthTick,
  meyDayScore,
} from "@/lib/citadel";

// Heatmap rhythm — 11px cells on a 3px gap, 14px row pitch, so the glyph
// heads (14px) sit level with their rows and the window stays compact.
const CELL_PX = 11;
const GAP_PX = 3;
const ROW_PITCH = CELL_PX + GAP_PX;
const HEAD_PX = 44;
const HEAD_GLYPH_PX = 14;

export default function CitadelStage() {
  // Live snapshots — `null` while the mirror loads (cold start only).
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const awards = useMeyStoreRows(meyQuestAwardsStore);

  // Realtime: marks from other sessions pull the whole mirror — the
  // widened subscription converges history, not just today.
  useEffect(() => {
    return subscribeMeyTranscendToday(getBrowserClient(), () => {});
  }, []);

  // The window anchors once per mount — it shouldn't shift under the reader.
  const days = useMemo(() => citadelWindowDays(), []);
  const cards = useMemo(() => citadelDaysNewestFirst(), []);
  const today = meyToday();

  // `element:day` → the day's mark state for the heatmap cells.
  const marks = useMemo(() => {
    if (boardRows === null) return null;
    const map = new Map<string, "done" | "off">();
    for (const row of boardRows) map.set(`${row.element}:${row.day}`, row.status);
    return map;
  }, [boardRows]);

  if (boardRows === null || awards === null || marks === null) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          <div className="grid gap-4" aria-label="Opening the citadel">
            <MeySkeletonText element="sun" lines={8} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="av-section-tight">
      <div className="av-container grid gap-8">
        <div>
          <p className="av-kicker">Air seat</p>
          <h1 className="av-h1">Citadel</h1>
          <p className="av-body">
            The board&rsquo;s last {CITADEL_WINDOW_DAYS} days — the marks you made, the grades you
            earned.
          </p>
        </div>

        <CitadelHeatmap days={days} marks={marks} />

        <div className="grid gap-4" aria-label="Days on the board">
          {cards.map((day) => (
            <CitadelDayCard key={day} day={day} today={today} boardRows={boardRows} awards={awards} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CitadelHeatmap({
  days,
  marks,
}: {
  days: string[];
  marks: Map<string, "done" | "off">;
}) {
  return (
    <MeyCard
      element="sun"
      className="w-full min-w-0"
      style={{ "--card-pad": "1rem" } as CSSProperties}
    >
      <p className="av-kicker-tight">The last {CITADEL_WINDOW_DAYS} days</p>
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          role="group"
          aria-label={`The board's last ${CITADEL_WINDOW_DAYS} days, one row per element`}
          style={{ width: "max-content" }}
        >
          {/* Month ticks — the short month on each month's first day. */}
          <div className="flex" aria-hidden="true">
            <span className="shrink-0" style={{ width: HEAD_PX }} />
            {days.map((day) => {
              const tick = meyDayMonthTick(day);
              return (
                <span key={day} className="flex-none" style={{ width: CELL_PX, marginRight: GAP_PX }}>
                  {tick && (
                    <span className="font-heading block text-left text-[10px] leading-none font-bold whitespace-nowrap text-av-ink-soft">
                      {tick}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          {/* One row per gateway element, glyph head sticky at the left. */}
          <div className="grid pt-1">
            {GATEWAY_ORDER.map((element) => (
              <div key={element} className="flex items-center">
                <span
                  className="sticky left-0 z-10 flex shrink-0 items-center justify-center bg-white text-av-ink"
                  style={{ width: HEAD_PX, height: ROW_PITCH }}
                >
                  <MeyGlyph element={element} size={HEAD_GLYPH_PX} label={GATEWAY_TAGS[element]} />
                </span>
                {days.map((day) => {
                  const mark = marks.get(`${element}:${day}`);
                  return (
                    <span
                      key={day}
                      aria-hidden="true"
                      title={`${GATEWAY_TAGS[element]} — ${meyDayLabel(day)}`}
                      className={
                        mark === "done"
                          ? "flex-none rounded-[3px] bg-av-accent"
                          : mark === "off"
                            ? "flex-none rounded-[3px] bg-av-ink/15"
                            : "flex-none rounded-[3px] bg-av-paper-2"
                      }
                      style={{ width: CELL_PX, height: CELL_PX, marginRight: GAP_PX }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MeyCard>
  );
}

function CitadelDayCard({
  day,
  today,
  boardRows,
  awards,
}: {
  day: string;
  today: string;
  boardRows: MeyTranscendRow[];
  awards: MeyQuestAwardRow[];
}) {
  const score = meyDayScore(day, boardRows, awards);
  const grade = meyScoreGrade(score.score);
  const doneElements = meyDayDoneElements(day, boardRows);

  return (
    <Link
      href={`/citadel/${day}`}
      className="block min-w-0"
      aria-label={`${meyDayLabel(day)} — grade ${grade}`}
    >
      <MeyCard
        element="sun"
        interactive
        className="w-full min-w-0"
        style={{ "--card-pad": "0.9rem" } as CSSProperties}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1.5">
            <p className="m-0 font-heading text-lg leading-none font-bold">
              {meyDayCardLabel(day)}
            </p>
            {day === today && (
              <MeyEyeTag element="sun" variant="accent" size="sm">
                Today
              </MeyEyeTag>
            )}
            {doneElements.length > 0 && (
              <span
                className="flex flex-wrap items-center gap-1"
                aria-label={`${doneElements.length} eyes done`}
              >
                {doneElements.map((element) => (
                  <DayMarkEye key={element} element={element} />
                ))}
              </span>
            )}
          </div>
          <MeyEyeTag element={meyScoreElement(score.score)} variant="solid" size="md" className="shrink-0">
            <span className="font-heading text-xl leading-none font-bold">{grade}</span>
          </MeyEyeTag>
        </div>
      </MeyCard>
    </Link>
  );
}
