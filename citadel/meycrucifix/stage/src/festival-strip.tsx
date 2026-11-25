import { FESTIVAL, FESTIVAL_TARGET } from "./festival";
import { FestivalLockup } from "./festival-lockup";
import { FestivalCountdown } from "./vendored/countdown";
import { AvatarEye } from "./vendored/eye";

/**
 * FestivalStrip — the identity band under the stream: the sun eye, the
 * countdown page's own lockup, and the countdown flush right and centred.
 */
export function FestivalStrip() {
  return (
    <div className="mey-stream-strip">
      <div className="mey-stream-strip-eye">
        <AvatarEye living />
      </div>

      <FestivalLockup className="mey-stream-strip-lockup" />

      <div className="mey-stream-strip-clock">
        <FestivalCountdown
          target={FESTIVAL_TARGET}
          label={`the ${FESTIVAL.name}`}
          doneLabel="GATES OPEN"
          className="mey-stream-clock"
        />
      </div>
    </div>
  );
}
