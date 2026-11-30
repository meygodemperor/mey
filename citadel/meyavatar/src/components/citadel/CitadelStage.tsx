/**
 * The citadel stage — the board's last 33 days. On top, a GitHub-style
 * heatmap: one row per gateway element (eye heads), one column per day,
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
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  GATEWAY_ORDER,
  MeyCard,
  MeyEye,
  MeyEyeTag,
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

// Heatmap rhythm — 22px cells on a 3px gap, 25px row pitch, so the eye
// heads (22px) sit level with their rows and the marks read at a glance.
const CELL_PX = 22;
const GAP_PX = 3;
const ROW_PITCH = CELL_PX + GAP_PX;
const HEAD_PX = 40;
const HEAD_EYE_PX = 22;

// Phones show a shorter window — nine days fit a ~350px viewport at the
// full cell size, so nothing scrolls and nothing overflows.
const MOBILE_WINDOW_DAYS = 9;

export default function CitadelStage() {
  // Live snapshots — `null` while the mirror loads (cold start only).
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const awards = useMeyStoreRows(meyQuestAwardsStore);

  // Realtime: marks from other sessions pull the whole mirror — the
  // widened subscription converges history, not just today.
  useEffect(() => {
    return subscribeMeyTranscendToday(getBrowserClient(), () => {});
  }, []);

  // The window tracks the sm breakpoint: 33 days from sm up, 9 on phones.
  // Initialized lazily so desktop never flashes the short window.
  const [wide, setWide] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia("(min-width: 640px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setWide(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const dayCount = wide ? CITADEL_WINDOW_DAYS : MOBILE_WINDOW_DAYS;
  const days = useMemo(() => citadelWindowDays(dayCount), [dayCount]);
  const cards = useMemo(() => citadelDaysNewestFirst(dayCount), [dayCount]);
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
        <CitadelHeatmap days={days} marks={marks} />

        <div className="grid gap-4 sm:grid-cols-2" aria-label="Days on the board">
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
  // The card grows rightward with the grid on desktop — no internal
  // scrolling. On phones the same card is container-width and the grid
  // scrolls inside it, eyes pinned at the left.
  return (
    <MeyCard
      element="sun"
      className="w-full min-w-0 sm:w-max justify-self-center"
      style={{ "--card-pad": "1rem" } as CSSProperties}
    >
      <p className="av-kicker-tight">The last {CITADEL_WINDOW_DAYS} days</p>
      <div className="overflow-x-auto sm:overflow-visible">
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
                  <span className="font-heading block text-left text-sm leading-none font-bold whitespace-nowrap text-av-ink-soft">
                    {tick}
                  </span>
                )}
              </span>
            );
          })}
        </div>
          {/* One row per gateway element, its eye head sticky at the left. */}
          <div className="grid pt-1">
            {GATEWAY_ORDER.map((element) => {
              const doneCount = days.reduce(
                (n, day) => (marks.get(`${element}:${day}`) === "done" ? n + 1 : n),
                0,
              );
              return (
                <div key={element} className="flex items-center">
                  <span
                    className="sticky left-0 z-10 flex shrink-0 items-center justify-center bg-white"
                    style={{ width: HEAD_PX, height: ROW_PITCH }}
                  >
                    <MeyEye element={element} size={HEAD_EYE_PX} label={GATEWAY_TAGS[element]} />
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
                  {/* The row's total — done days over the window. */}
                  <span className="flex-none pl-3 font-heading text-sm leading-none font-bold text-av-ink-soft">
                    {doneCount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </MeyCard>
  );
}

/** Split a list into rows of at most `per` items — the eyes' row cap. */
function chunkMeyEyes<T>(items: T[], per: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
  return rows;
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
      className="block min-w-0 h-full"
      aria-label={`${meyDayLabel(day)} — grade ${grade}`}
    >
      <MeyCard
        element="sun"
        interactive
        className="w-full min-w-0 h-full"
        style={{ "--card-pad": "0.9rem" } as CSSProperties}
      >
        {/* Date top left with the Today chip, grade top right, eyes directly
         * under the date row — the column flows from the top, so cards whose
         * eyes wrap still start level with their neighbor's. */}
        <div className="flex h-full min-w-0 flex-col gap-2">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <p className="m-0 flex min-w-0 items-baseline gap-2 font-heading text-lg leading-none font-bold">
              {meyDayCardLabel(day)}
              {day === today && (
                <MeyEyeTag element="sun" variant="accent" size="sm" className="shrink-0">
                  Today
                </MeyEyeTag>
              )}
            </p>
            <MeyEyeTag element={meyScoreElement(score.score)} variant="solid" size="md" className="shrink-0">
              <span className="font-heading text-xl leading-none font-bold">{grade}</span>
            </MeyEyeTag>
          </div>
          {doneElements.length > 0 && (
            <span
              className="grid flex-1 content-center gap-1"
              aria-label={`${doneElements.length} eyes done`}
            >
              {/* Centered rows of at most six eyes. */}
              {chunkMeyEyes(doneElements, 6).map((row, i) => (
                <span key={i} className="flex items-center justify-center gap-1">
                  {row.map((element) => (
                    <DayMarkEye key={element} element={element} />
                  ))}
                </span>
              ))}
            </span>
          )}
        </div>
      </MeyCard>
    </Link>
  );
}
