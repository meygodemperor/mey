import { MeyCountdown, MeyEye } from "@meymatrix/ui";
import { FestivalLockup } from "./festival-lockup";
import { FESTIVAL, FESTIVAL_TARGET } from "./mock-data";

/**
 * FestivalStrip — the identity band under the stream. Left: the sun eye and
 * the countdown page's own lockup (date tag, wordmark, sticker). Right: the
 * real festival countdown, pushed to the edge.
 */
export function FestivalStrip() {
  return (
    <div className="mey-stream-strip">
      <div className="mey-stream-strip-eye">
        <MeyEye
          element="sun"
          crop
          fluid
          glow={false}
          label="MeyAvatar — the sun and the eye"
        />
      </div>

      <FestivalLockup className="mey-stream-strip-lockup" />

      <div className="mey-stream-strip-clock">
        <MeyCountdown
          element="sun"
          target={FESTIVAL_TARGET}
          label={`the ${FESTIVAL.name}`}
          doneLabel="GATES OPEN"
          className="mey-stream-clock"
        />
      </div>
    </div>
  );
}
