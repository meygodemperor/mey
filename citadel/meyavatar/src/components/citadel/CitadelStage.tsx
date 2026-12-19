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
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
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
import { meyTranscendStore, subscribeMeyTranscendToday, type MeyTranscendRow } from "@/lib/transcend";
import { useMeyToday } from "@/lib/use-mey-today";
import DayMarkEye from "./DayMarkEye";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import {
  meyScoreElement,
  meyScoreGrade,
  meyScoreTagCssVars,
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
  type MeyDayScore,
} from "@/lib/citadel";

// Heatmap rhythm — 22px cells on a 3px gap, 25px row pitch, so the eye
// heads (22px) sit level with their rows and the marks read at a glance.
const CELL_PX = 22;
const GAP_PX = 3;
const PITCH_PX = CELL_PX + GAP_PX;
const ROW_PITCH = PITCH_PX;
const HEAD_PX = 40;
const HEAD_EYE_PX = 22;
// The row total's span — the 12px lead plus up to two bold digits.
const TOTAL_SPAN_PX = 33;
// The heatmap card's own chrome — 1rem pad each side plus its border —
// which the measured wrapper width must give up before the grid is sized.
// Missing this is what used to push 1–2 extra days past the viewport.
const CARD_CHROME_PX = 40;
// The window never dips below a week, however narrow the viewport.
const MIN_WINDOW_DAYS = 7;
// Day cards page in — the heatmap keeps its own window, but the history
// below grows a page at a time as you scroll, back to the user's start.
const CARD_PAGE_DAYS = 14;

/** Whole days from `oldest` back to `newest`, inclusive (YYYY-MM-DD keys). */
function daySpanCount(newest: string, oldest: string): number {
  const span = Math.round((Date.parse(newest) - Date.parse(oldest)) / 86400000) + 1;
  return Math.max(1, span);
}

export default function CitadelStage() {
  // Live snapshots — `null` while the mirror loads (cold start only).
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const awards = useMeyStoreRows(meyQuestAwardsStore);

  // Realtime: marks from other sessions pull the whole mirror — the
  // widened subscription converges history, not just today.
  useEffect(() => {
    return subscribeMeyTranscendToday(getBrowserClient(), () => {});
  }, []);

  // Desktop gets the full 33-day window; phones scale the count to the
  // measured width so the grid always fits. The effect runs before paint
  // on mount, so there's no count flash. It re-runs when the mirrors land
  // because the heatmap only mounts after loading — measuring during the
  // skeleton would find no box and stick at 33 days forever.
  const gridBoxRef = useRef<HTMLDivElement | null>(null);
  const [dayCount, setDayCount] = useState(CITADEL_WINDOW_DAYS);
  const dataReady = boardRows !== null && awards !== null;

  useLayoutEffect(() => {
    const box = gridBoxRef.current;
    const mq = window.matchMedia("(min-width: 640px)");
    if (!box) return;
    const measure = () => {
      if (mq.matches) {
        setDayCount((prev) => (prev === CITADEL_WINDOW_DAYS ? prev : CITADEL_WINDOW_DAYS));
        return;
      }
      const count = Math.floor((box.clientWidth - HEAD_PX - TOTAL_SPAN_PX - CARD_CHROME_PX) / PITCH_PX);
      const next = Math.max(MIN_WINDOW_DAYS, Math.min(CITADEL_WINDOW_DAYS, count));
      setDayCount((prev) => (prev === next ? prev : next));
    };
    measure();
    mq.addEventListener("change", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
    };
  }, [dataReady]);

  const today = useMeyToday();
  const days = useMemo(() => citadelWindowDays(dayCount), [dayCount, today]);

  // The history floor: the earliest day with any mark or award — the
  // list bottoms out on the first graded day, never before it.
  const oldestDay = useMemo(() => {
    if (boardRows === null || awards === null) return null;
    let first: string | null = null;
    for (const row of boardRows) {
      if (first === null || row.day < first) first = row.day;
    }
    for (const award of awards) {
      if (first === null || award.day < first) first = award.day;
    }
    return first;
  }, [boardRows, awards]);

  // Paginated newest-first cards: a page at a time, capped at the floor.
  // New users (no history yet) get one quiet page of upcoming days.
  const [cardCount, setCardCount] = useState(CARD_PAGE_DAYS);
  const totalCards = oldestDay ? daySpanCount(today, oldestDay) : CARD_PAGE_DAYS;
  const visibleCards = Math.min(cardCount, totalCards);
  const cards = useMemo(() => citadelDaysNewestFirst(visibleCards), [visibleCards, today]);

  // The sentinel pulls the next page as it nears the viewport.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || visibleCards >= totalCards) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setCardCount((c) => Math.min(c + CARD_PAGE_DAYS, totalCards));
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visibleCards, totalCards]);
  // One tiny letter grade per heatmap column — the window's bottom row.
  const dayScores = useMemo(
    () => days.map((day) => meyDayScore(day, boardRows ?? [], awards ?? [])),
    [days, boardRows, awards],
  );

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
          <SeatSlugHeader
            title="History"
            centerHref="/citadel"
            eyes={[
              { element: "air", label: "Citadel", href: "/citadel" },
              { element: "abyss", label: "History", href: "/citadel/history" },
            ]}
            prev={{ label: "Calendar", href: "/citadel/calendar" }}
            next={{ label: "Calendar", href: "/citadel/calendar" }}
          />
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
        <SeatSlugHeader
            title="History"
            centerHref="/citadel"
            eyes={[
              { element: "air", label: "Citadel", href: "/citadel" },
              { element: "abyss", label: "History", href: "/citadel/history" },
            ]}
            prev={{ label: "Calendar", href: "/citadel/calendar" }}
            next={{ label: "Calendar", href: "/citadel/calendar" }}
          />
        <CitadelHeatmap days={days} marks={marks} dayCount={dayCount} dayScores={dayScores} gridBoxRef={gridBoxRef} />

        <div className="grid gap-4 sm:grid-cols-2" aria-label="Days on the board">
          {cards.map((day) => (
            <CitadelDayCard key={day} day={day} today={today} boardRows={boardRows} awards={awards} />
          ))}
        </div>
        {visibleCards < totalCards && <div ref={sentinelRef} aria-hidden="true" className="h-1" />}
      </div>
    </section>
  );
}

function CitadelHeatmap({
  days,
  marks,
  dayCount,
  dayScores,
  gridBoxRef,
}: {
  days: string[];
  marks: Map<string, "done" | "off">;
  dayCount: number;
  dayScores: MeyDayScore[];
  gridBoxRef: RefObject<HTMLDivElement | null>;
}) {
  // The wrapper is the space the heatmap may fill — the stage measures it
  // and picks the day count. The card hugs the grid and centers in the
  // space, so it is never bigger than the space nor dwarfed by it. Clip-x
  // keeps stray pixels (month ticks, rounding) off the page's scroll width.
  return (
    <div ref={gridBoxRef} className="w-full min-w-0 overflow-x-clip">
      <MeyCard element="sun" className="w-max mx-auto" style={{ "--card-pad": "1rem" } as CSSProperties}>
        <p className="av-kicker-tight">The last {dayCount} days</p>
        <div
          role="group"
          aria-label={`The board's last ${dayCount} days, one row per element`}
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
          {/* The window's bottom row — one genuine grade tag per day column. */}
          <div className="flex items-center pt-1" aria-hidden="true">
            <span className="shrink-0" style={{ width: HEAD_PX }} />
            {days.map((day, i) => {
              const score = dayScores[i];
              const grade = score ? meyScoreGrade(score.score) : "";
              return (
                <MeyEyeTag
                  key={day}
                  element={score ? meyScoreElement(score.score) : "sun"}
                  variant="solid"
                  size="sm"
                  cssVars={score ? meyScoreTagCssVars(score.score) : undefined}
                  title={`${grade} — ${meyDayLabel(day)}`}
                  className="flex-none"
                  style={{ width: CELL_PX, marginRight: GAP_PX, fontSize: "0.6rem", paddingInline: 0 }}
                >
                  {grade}
                </MeyEyeTag>
              );
            })}
            <span className="flex-none" style={{ width: TOTAL_SPAN_PX }} />
          </div>
        </div>
      </MeyCard>
    </div>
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
            <span className="flex min-w-0 items-center gap-2">
              <span className="av-kicker-tight m-0">{meyDayCardLabel(day)}</span>
              {day === today && (
                <MeyEyeTag element="sun" variant="accent" size="sm" className="shrink-0">
                  Today
                </MeyEyeTag>
              )}
            </span>
            <MeyEyeTag element={meyScoreElement(score.score)} variant="solid" size="md" className="shrink-0" cssVars={meyScoreTagCssVars(score.score)}>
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
