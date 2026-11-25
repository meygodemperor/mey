import type { ReactNode } from "react";
import { FestivalStrip } from "./festival-strip";

export interface StageProps {
  /** Live feed (or the demo's countdown page). Fills the framed stream panel. */
  screen: ReactNode;
  /** Live webcam feed (or the demo's still). Fills the framed camera panel. */
  camera: ReactNode;
  /** The chat rail's content. */
  chat: ReactNode;
}

/**
 * Stage — the 16:9 broadcast slate. This is the program: the Pi's screen is
 * captured and sent to Twitch, so the layout is the output.
 *
 *   stream (top left)  |  chat rail (right, unframed)
 *   strip  (under)     |  camera   (rail bottom, centred)
 *
 * The stream is height-driven: it fills the frame between the strip and the
 * margins, and the rail takes whatever width is left. At 16:9 the geometry is
 * resolution-independent — 1280×720 and 1920×1080 look identical.
 */
export function Stage({ screen, camera, chat }: StageProps) {
  return (
    <div className="mey-stage">
      <div className="mey-stage__ambient" aria-hidden="true">
        <div className="mey-stage__grain" />
      </div>

      <div className="mey-stream-viewport">
        <h1 className="mey-sr-only">MeyAvatar Superhero Festival — live stage</h1>
        <div className="mey-stream-stage">
          <div className="mey-stream-canvas">
            <div className="mey-stream-main">
              <div className="mey-stream-panel mey-stream-panel--screen">{screen}</div>
            </div>

            <FestivalStrip />

            <aside className="mey-stream-rail" aria-label="Chat and camera">
              {chat}
              <div className="mey-stream-panel mey-stream-panel--camera">{camera}</div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
