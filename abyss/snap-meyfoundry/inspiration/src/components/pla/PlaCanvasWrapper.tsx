"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFoundryTheme } from "@/stores/foundryTheme";
import { cn } from "@/lib/cn";

const PlaCanvas = dynamic(() => import("./PlaCanvas"), {
  ssr: false,
  loading: () => null,
});

type WrapperProps = {
  seed: number;
  color?: string;
  variant?: "cat" | "dragon" | "vase" | "fidget" | "auto";
  modelUrl?: string;
  /** Pre-rendered poster shown by default — while loading, off-screen, or on failure. */
  posterSrc?: string;
};

class PlaErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // A failed WebGL context (e.g. postprocessing reading a lost context)
    // must degrade to the poster instead of killing the page.
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

function hasWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Poster-first 3D: the pre-rendered PNG is the default. The live WebGL
 * canvas mounts only near the viewport (context budget) when 3D is enabled
 * and WebGL exists, fading in over the poster once its first frame lands.
 * Any failure leaves the poster in place.
 */
export default function PlaCanvasWrapper({ posterSrc = "/logo.svg", ...props }: WrapperProps) {
  const { models3d } = useFoundryTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const webglOk = useMemo(hasWebGL, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const showCanvas = inView && models3d && webglOk;

  return (
    <div ref={ref} className="relative h-[340px] overflow-hidden bg-transparent md:h-[400px]">
      <img
        src={posterSrc}
        alt="3D print preview"
        draggable={false}
        onError={(e) => {
          // Missing poster (not captured yet) degrades to the logo mark.
          if (!e.currentTarget.src.endsWith("/logo.svg")) e.currentTarget.src = "/logo.svg";
        }}
        className={cn(
          "absolute inset-0 h-full w-full object-contain transition-opacity duration-500",
          ready && showCanvas ? "pointer-events-none opacity-0" : "opacity-100",
        )}
      />
      {showCanvas && (
        <PlaErrorBoundary>
          <PlaCanvas {...props} onCreated={() => setReady(true)} />
        </PlaErrorBoundary>
      )}
    </div>
  );
}
