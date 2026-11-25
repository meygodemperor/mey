/**
 * The full-viewport gateway stage. It reserves the fixed nav's space with
 * padding, then sizes the mandala to the remaining height/width so the page
 * never scrolls. Kept as a client component so the derived `GATEWAY_UNITS`
 * value stays on the client side of the boundary — importing it into the
 * server page would yield a client reference, not the numbers.
 *
 * Each eye is a seat: tap opens its page, hold toggles it in place. Tag
 * skins ride the live board snapshot (done → solid, else ink) — stored rows
 * paint on first render, so navigating back never flashes empty + F.
 */
"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { GATEWAY_UNITS, MeyCard, MeyEyeTag, MeyGateway, type MeyGatewayElement } from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { slugFromElement } from "@/lib/gateway-slugs";
import {
  meyToday,
  meyTranscendStore,
  readMeyTranscendToday,
  subscribeMeyTranscendToday,
  writeMeyTranscend,
} from "@/lib/transcend";
import { meyScoreElement, meyScoreGrade, meyQuestAwardsStore } from "@/lib/quests";
import { getBrowserClient } from "@meymatrix/supabase/client";

/** Fit the whole mandala inside the nav-safe part of the viewport. */
const GATEWAY_ASPECT = GATEWAY_UNITS.w / GATEWAY_UNITS.h;
const GATEWAY_WIDTH = `min(100%, calc((100dvh - var(--gateway-clear)) * ${GATEWAY_ASPECT}))`;

export default function GatewayStage() {
  const router = useRouter();
  // Live snapshots — `null` while the mirror loads (cold start only). After
  // the first prime, remounts serve stored rows synchronously: no defaults.
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const awards = useMeyStoreRows(meyQuestAwardsStore);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  // Wallpaper mode (?wallpaper=1) reserves a 66px strip above the desktop
  // taskbar: the page reflows inside the smaller box, so no seat hides
  // under the panel. Read client-side to avoid a Suspense boundary.
  // Otherwise this is the normal site: taps open seat pages, holds toggle.
  const [wallpaperMode, setWallpaperMode] = useState(false);
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      setWallpaperMode(params.get("wallpaper") === "1");
    } catch {
      // Non-browser render — stay in normal mode.
    }
  }, []);

  const loading = boardRows === null || awards === null;

  const todayRows = useMemo(() => {
    if (boardRows === null) return null;
    const day = meyToday();
    return boardRows.filter((row) => row.day === day);
  }, [boardRows]);

  // The grade rides the live snapshots — board dones plus banked bonus.
  const score = useMemo(() => {
    const day = meyToday();
    const dones = todayRows?.filter((row) => row.status === "done").length ?? 0;
    const bonus =
      awards?.filter((award) => award.day === day).reduce((sum, award) => sum + award.points, 0) ?? 0;
    return { score: dones + bonus, dones, bonus };
  }, [todayRows, awards]);

  useEffect(() => {
    // Realtime: other sessions' marks pull into the mirror within a second
    // or two, which patches the snapshots and re-renders us — no reload.
    return subscribeMeyTranscendToday(getBrowserClient(), () => {});
  }, []);

  const doneByElement = useMemo(
    () => new Map((todayRows ?? []).map((row) => [row.element, row.status === "done"])),
    [todayRows],
  );

  // Hold toggles in place — flip today's status, keep the note, no page.
  // The store write patches the snapshot, so the tag flips instantly.
  async function toggleBoard(element: MeyGatewayElement) {
    const current = (await readMeyTranscendToday()).find((row) => row.element === element);
    await writeMeyTranscend(element, current?.status === "done" ? "off" : "done", current?.note ?? "");
  }

  function gatewayTags(element: MeyGatewayElement) {
    const title = GATEWAY_TAGS[element];
    if (!title) return undefined;
    // While loading, tags stay unskinned (no tag) rather than flashing ink.
    if (loading) return undefined;
    return {
      bottomTag: (
        <MeyEyeTag element="sun" variant={doneByElement.get(element) ? "solid" : "ink"} size="sm">
          {title}
        </MeyEyeTag>
      ),
    };
  }

  return (
    <div
      data-gateway-page
      className={
        "relative grid h-[100dvh] w-full place-items-center overflow-hidden px-0 pt-24 pb-28 [--gateway-clear:7rem] select-none sm:px-8 sm:pt-52 " +
        (wallpaperMode
          ? "sm:pb-[66px] sm:[--gateway-clear:21.5rem]"
          : "sm:pb-4 sm:[--gateway-clear:18rem]")
      }
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-20 flex flex-col items-center sm:top-36">
        <button
          type="button"
          aria-expanded={breakdownOpen}
          aria-label="Score breakdown"
          onClick={() => setBreakdownOpen((v) => !v)}
          className="pointer-events-auto cursor-pointer bg-transparent p-0"
          disabled={loading}
        >
          <MeyEyeTag element={meyScoreElement(score.score)} variant="solid" size="lg">
            <span className="font-heading text-[3.5rem] leading-none font-bold text-av-paper sm:text-[4.5rem]">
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
        label="Transcend — the Mey gateway"
        tags={gatewayTags}
        onSeat={(element) => router.push(`/transcend/${slugFromElement(element)}`)}
        onSeatHold={(element) => void toggleBoard(element)}
        style={{ width: GATEWAY_WIDTH }}
      />
    </div>
  );
}
