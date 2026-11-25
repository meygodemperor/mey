"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { SIGIL_BOUNDS, FILL } from "@meygod/core/vigil";

const SigilCanvas = dynamic(
  () => import("@meygod/core/three").then((m) => m.SigilCanvas),
  { ssr: false, loading: () => null }
);

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * SigilStill — the survey hero sigil. The live 3D gaze (tilt 24, eye upon
 * the viewer), standing perfectly still; the pre-rendered icon stands
 * behind as backup (LCP + no-WebGL fallback). Law: PNG is backup only —
 * 3D everywhere else. Always centered.
 */
export default function SigilStill({ className }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        }
      },
      { rootMargin: "150px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className={`mx-auto w-[200px] sm:w-[360px] ${className || ""}`}>
      <div
        ref={containerRef}
        className="h-full w-full"
        role="img"
        aria-label="The MeyGOD sigil — a glowing red hexagram gazing down, with a white eye and dark pupil, standing still."
        style={{
          position: "relative",
          aspectRatio: `${SIGIL_BOUNDS.width} / ${SIGIL_BOUNDS.height}`,
          overflow: "visible",
        }}
      >
        <div
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-500"
          style={{ opacity: inView && live ? 0 : 1 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon_3d_nobg.png"
            alt=""
            aria-hidden="true"
            className="object-contain"
            style={{ width: `${FILL * 100}%`, height: `${FILL * 100}%`, filter: "drop-shadow(0 0 12px rgba(255,6,6,0.45))" }}
          />
        </div>

        {inView && (
          <div className="absolute inset-0" style={{ overflow: "visible" }}>
            <SceneBoundary>
              <SigilCanvas
                onLive={() => setLive(true)}
                scene={{ tilt: 24, still: true, calm: true, interactive: false }}
              />
            </SceneBoundary>
          </div>
        )}
      </div>
    </div>
  );
}
