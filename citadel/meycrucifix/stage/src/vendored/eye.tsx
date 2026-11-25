import { EYE_D, PUPIL } from "./eye-geometry";
import { SHAPE_D, TIGHT_VIEW_BOX } from "./sun-geometry";
import { BlinkStyle, useLivingEye } from "./eye/use-living-eye";
import "./eye.css";

/**
 * AvatarEye — the sun emblem, vendored from `@meymatrix/ui`.
 *
 * Living eyes run the kit's exact gaze loop (wander-only port: the kiosk has
 * no pointer, so this is always the kit's idle behaviour) — eased saccades
 * with upward bias, per-element blink phase plus a burst every 4th saccade.
 * Static on the chat avatar, alive in the strip.
 */
export function AvatarEye({
  label = "MeyAvatar — the sun and the eye",
  living = false,
}: {
  label?: string;
  /** Wander + blink, driven by the kit-exact gaze loop. Static when off. */
  living?: boolean;
}) {
  const [, , w, h] = TIGHT_VIEW_BOX.split(" ").map(Number);
  const { wrapRef, pupilRef, blinkClass, blinkDelay } = useLivingEye(
    "sun",
    { frame: TIGHT_VIEW_BOX, pupil: PUPIL },
    living,
  );

  return (
    <div
      ref={living ? wrapRef : undefined}
      className={["mey-eye", living ? "mey-eye--living" : ""].filter(Boolean).join(" ")}
      style={{ aspectRatio: `${w} / ${h}` }}
      role="img"
      aria-label={label}
    >
      {living && <BlinkStyle id={blinkClass} delay={blinkDelay} />}
      <svg viewBox={TIGHT_VIEW_BOX} width="100%" height="100%">
        {/* No fillRule: the asset's blades are a nonzero union. evenodd
         * punches the overlap out, which shows white around the eye. */}
        <path d={SHAPE_D} fill="var(--color-accent)" />
        <g className={blinkClass}>
          <path d={EYE_D} fill="#ffffff" />
        </g>
        <g className={blinkClass}>
          <g ref={living ? pupilRef : undefined}>
            <circle cx={PUPIL.cx} cy={PUPIL.cy} r={PUPIL.r} fill="#030d07" />
          </g>
        </g>
      </svg>
    </div>
  );
}
