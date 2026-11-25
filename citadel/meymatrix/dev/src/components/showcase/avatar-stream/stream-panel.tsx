import Image from "next/image";
import { MeyCountdown, MeyEye } from "@meymatrix/ui";
import type { ReactNode } from "react";
import { FestivalLockup } from "./festival-lockup";
import { FESTIVAL, FESTIVAL_TARGET } from "./mock-data";

/**
 * StreamPanel — the framed media surface. Two uses (screen and webcam) share
 * one chrome: rounded, 2px ink, hard offset shadow. The whole panel is a
 * decorative image to assistive tech.
 */
export function StreamPanel({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={["mey-stream-panel", className].filter(Boolean).join(" ")}
      data-tier="mock"
      role="img"
      aria-label={label}
    >
      {children}
    </div>
  );
}

/**
 * StreamScreen — the shared screen. Nothing but the festival countdown page:
 * the eye, its lockup, the clock. Drawn in DOM so it stays crisp at any canvas
 * size and needs no binary asset.
 */
export function StreamScreen() {
  return (
    <div className="mey-screen">
      <div className="mey-screen-page">
        <div className="mey-screen-eye">
          <MeyEye element="sun" crop fluid glow={false} />
        </div>
        <FestivalLockup className="mey-screen-lockup" />
        <MeyCountdown
          element="sun"
          target={FESTIVAL_TARGET}
          label={`the ${FESTIVAL.name}`}
          doneLabel="GATES OPEN"
          className="mey-screen-clock"
        />
      </div>
    </div>
  );
}

export function StreamScreenPanel() {
  return (
    <StreamPanel label="Mock stream: the MeyAvatar festival countdown page">
      <StreamScreen />
    </StreamPanel>
  );
}

/** CameraPanel — the webcam feed, framed like the stream's sibling. */
export function CameraPanel() {
  return (
    <StreamPanel label="Mock webcam feed" className="mey-stream-panel--camera">
      <Image
        src="/personal-bw.jpg"
        alt=""
        fill
        unoptimized
        sizes="(max-width: 1023px) 100vw, 24vw"
        className="mey-stream-media"
      />
    </StreamPanel>
  );
}
