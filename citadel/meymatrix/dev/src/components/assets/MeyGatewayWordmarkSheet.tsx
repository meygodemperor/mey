"use client";

import { useEffect, useRef, useState } from "react";
import { MeyWordmark } from "@meymatrix/ui";
import { MeyPrintDeck } from "@meymatrix/ui/print";

/** Total lockup width on the board, mm — 22% under the 540 mm attempt. */
const TARGET_W = 421;
/** Artwork row height, mm — fixed so registration sits at known corners. */
const ART_H = 150;

const MARK_SCALE = 1.25; // Gateway runs 1.25x the Mey base size (lockup canon)
const GATE_LETTER_SPACING = -0.01; // em (mark), 7 chars incl. trailing
const MARK_GAP = -0.04; // em (mark) pull toward Mey

/**
 * MeyGatewayWordmarkSheet — the MeyGateway lockup tiled across two portrait
 * sheets via MeyPrintDeck. Each sheet holds a 297x210mm landscape stage
 * rotated 90°; the real <MeyWordmark element="way"> renders once per sheet and
 * the deck windows it to each tile (+bleed, always). Registration (full-span
 * trim lines, bleed guides, marks on the shared tile corners, cal bar)
 * comes from the deck, so aligning marks aligns artwork exactly.
 *
 * Sizing is analytic (canvas measureText at 100px, em fractions, CSS mm) so
 * browser zoom can never corrupt the physical fit — no rendered measurement.
 */
export function MeyGatewayWordmarkSheet({ bw }: { bw: boolean }) {
  // Lockup base font-size in mm; null until fitted (sheets stay hidden).
  const [sizeMm, setSizeMm] = useState<number | null>(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    let live = true;
    const cv = document.createElement("canvas").getContext("2d");
    if (!cv) return;
    const fit = async () => {
      if (fittedRef.current) return;
      try {
        await Promise.all([
          document.fonts.load('700 100px "Chakra Petch", sans-serif'),
          document.fonts.load('700 100px "Space Grotesk", sans-serif'),
        ]);
      } catch {
        // fall back to whatever face is available; size stays sane
      }
      if (!live) return;
      const adv = (font: string, text: string) => {
        cv.font = font;
        return cv.measureText(text).width / 100; // em fraction
      };
      const emMey = adv('700 100px "Chakra Petch", sans-serif', "Mey");
      const emGate = adv('700 100px "Space Grotesk", sans-serif', "Gateway");
      const totalEm =
        emMey + MARK_SCALE * (emGate + GATE_LETTER_SPACING * 7 + MARK_GAP);
      if (totalEm > 0) {
        fittedRef.current = true;
        setSizeMm(TARGET_W / totalEm);
      }
    };
    fit();
    document.fonts?.ready.then(() => {
      fittedRef.current = false;
      fit();
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <div style={sizeMm === null ? { visibility: "hidden" } : undefined}>
      <MeyPrintDeck
        cols={2}
        rows={1}
        artW={TARGET_W}
        artH={ART_H}
        bleed={15}
        pageW={210}
        pageH={297}
        stageW={297}
        stageH={210}
        rotateStage
        labels={false}
        calBar
        bw={bw}
      >
        <span className="gw-lockup" style={{ fontSize: `${sizeMm ?? 20}mm` }}>
          <MeyWordmark element="way" mode="light" />
        </span>
      </MeyPrintDeck>
    </div>
  );
}
