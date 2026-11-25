"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandName from "@/components/BrandName";
import Sigil3D from "@/components/three/Sigil3D";
import { Countdown } from "@/components/festival/Countdown";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { FESTIVAL_DATE, FESTIVAL_DAY_LABEL, FESTIVAL_TAGLINE } from "@/lib/festival";
import {
  solveScale,
  vigilLayout,
  TITLE_LINE,
  TAG_LINE,
} from "@/lib/vigil-layout";

function SigilGlow({
  halo,
  width,
  children,
}: {
  halo: number;
  width: number;
  children: React.ReactNode;
}) {
  return (
    <div className="relative" style={{ width }} data-testid="vigil-sigil">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: halo,
          height: halo,
          background:
            "radial-gradient(circle, rgba(255,6,6,0.10) 0%, rgba(255,6,6,0.04) 45%, transparent 70%)",
          filter: "blur(28px)",
        }}
      />
      {children}
    </div>
  );
}

export function CountdownClient() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<{ w: number; h: number } | null>(null);
  const [scale, setScale] = useState(1);

  // Track the main element (h-dvh, full-bleed) as the layout viewport.
  useLayoutEffect(() => {
    const main = rootRef.current?.parentElement;
    if (!main) return;
    const update = () => {
      const r = main.getBoundingClientRect();
      setView((v) =>
        v && Math.abs(v.w - r.width) < 1 && Math.abs(v.h - r.height) < 1
          ? v
          : { w: r.width, h: r.height }
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(main);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const S = view ? solveScale(view.w, view.h) * scale : null;
  const stackMounted = S !== null;

  // Fonts load asynchronously and change metrics after first layout. A
  // ResizeObserver on the stack bumps this tick so the measure-and-correct
  // effect re-runs on every real size change.
  const [stackTick, setStackTick] = useState(0);
  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const ro = new ResizeObserver(() => setStackTick((t) => t + 1));
    ro.observe(stack);
    return () => ro.disconnect();
  }, [stackMounted]);

  // Measure-and-correct pass: every box scales linearly with S, so one
  // correction of |stack height / viewport height| converges exactly. The
  // measurement is synchronous against the just-committed DOM, which keeps
  // the loop finite; the RO tick re-runs it after late font loads.
  useLayoutEffect(() => {
    if (!view || S === null) return;
    const main = rootRef.current?.parentElement;
    const stack = stackRef.current;
    if (!main || !stack) return;
    const mainRect = main.getBoundingClientRect();
    const stackH = stack.getBoundingClientRect().height;
    // Widest child bounding box (scrollWidth is polluted by the absolutely
    // positioned glow halo, so measure children directly).
    let maxChildW = 0;
    for (const child of Array.from(stack.children)) {
      maxChildW = Math.max(maxChildW, child.getBoundingClientRect().width);
    }
    if (stackH <= 0 || maxChildW <= 0) return;
    const ratio = Math.min(mainRect.height / stackH, (mainRect.width * 0.94) / maxChildW);
    if (Math.abs(ratio - 1) > 0.004) {
      setScale((cur) => cur * ratio);
    }
  }, [view, S, stackTick]);

  const L = S !== null ? vigilLayout(S) : null;

  return (
    <div
      ref={rootRef}
      className="h-full flex flex-col items-center justify-center overflow-hidden vigil-drift"
    >
      {L && (
        <div ref={stackRef} className="flex flex-col items-center" style={{ width: S ?? 0 }} data-testid="vigil-stack">
          <SigilGlow halo={L.halo} width={L.sigilBox.width}>
            <Sigil3D className="block w-full" />
          </SigilGlow>

          <Link
            href="/festival"
            className="relative z-10 flex flex-col items-center"
            style={{ marginTop: -L.titleOverlap }}
            aria-label="Return to the festival"
            data-testid="vigil-title"
          >
            <AnimatedShinyText
              shimmerWidth={180}
              gradientFrom="transparent"
              gradientVia="rgba(255,6,6,0.6)"
              gradientTo="transparent"
            >
              <BrandName style={{ fontSize: L.titleFont, lineHeight: TITLE_LINE }} />
            </AnimatedShinyText>
            <h1
              style={{
                fontFamily: "var(--font-god)",
                color: "var(--color-accent)",
                fontSize: L.festivalFont,
                lineHeight: TITLE_LINE,
                marginTop: -L.festivalLift,
                textShadow: "0 0 20px rgba(255,6,6,0.5), 0 0 40px rgba(255,6,6,0.25)",
              }}
            >
              FESTIVAL
            </h1>
          </Link>

          <div style={{ marginTop: L.gapTitleCd }} data-testid="vigil-countdown">
            <Countdown
              target={FESTIVAL_DATE}
              size="lg"
              valueSize={L.cdFont}
              labelSize={L.cdLabelFont}
              labelGap={L.cdLabelGap}
              minWidth={L.cdMinWidth}
              gap={L.cdGap}
            />
          </div>

          <div style={{ marginTop: L.gapCdTag }} data-testid="vigil-tagline">
            <p
              className="text-text uppercase tracking-[0.35em] text-center"
              style={{ fontSize: L.tagFont, lineHeight: TAG_LINE }}
            >
              {FESTIVAL_TAGLINE}
            </p>
            <p
              className="text-text-muted text-center"
              style={{ fontSize: L.dayFont, lineHeight: TAG_LINE, marginTop: L.tagGap }}
            >
              {FESTIVAL_DAY_LABEL}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
