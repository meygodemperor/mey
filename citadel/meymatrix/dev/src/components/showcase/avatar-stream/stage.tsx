import { CameraPanel, StreamScreenPanel } from "./stream-panel";
import { FestivalStrip } from "./festival-strip";
import { StreamChat } from "./stream-chat";

/**
 * AvatarStreamStage — the 16:9 broadcast slate.
 *
 *   stream (top left)  |  chat rail (right, unframed)
 *   strip  (under)     |  camera   (rail bottom)
 *
 * Everything sizes in `cqw` inside `.mey-stream-stage`, so 1920×1080 is the
 * reference frame and every other viewport is a proportional scale of it.
 */
export function AvatarStreamStage() {
  return (
    <div className="mey-stream-viewport">
      <h1 className="sr-only">MeyAvatar Superhero Festival — live stream showcase</h1>
      <div className="mey-stream-stage">
        <div className="mey-stream-canvas">
          <div className="mey-stream-main">
            <StreamScreenPanel />
          </div>

          <FestivalStrip />

          <aside className="mey-stream-rail" aria-label="Chat and camera">
            <StreamChat />
            <CameraPanel />
          </aside>
        </div>
      </div>
    </div>
  );
}
