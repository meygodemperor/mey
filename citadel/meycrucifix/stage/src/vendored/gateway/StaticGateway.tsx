/**
 * Living gateway board — vendored MeyGateway (eye-mode) minus interactivity.
 *
 * Same seats, same spread, same tag baselines as `@meymatrix/ui`'s
 * `MeyGateway`; each seat is a living emblem (wandering pupil + blinks,
 * exactly like the kit's MeyEye) plus an optional bottom tag. Seats render
 * as divs, never buttons: the offline board is glance-only.
 */
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import {
  GATEWAY_EYE_D,
  GATEWAY_EMBLEMS,
  GATEWAY_PUPIL,
  GATEWAY_SHARED_VIEW_BOX,
} from "./emblems";
import { BlinkStyle, useLivingEye } from "../eye/use-living-eye";
import {
  GATEWAY_FRAME_ASPECT,
  GATEWAY_ITEM_W_PCT,
  GATEWAY_ORDER,
  GATEWAY_POSITIONS,
  GATEWAY_TAG_BASELINE,
  GATEWAY_TAG_GAP_PX,
  GATEWAY_TAG_PAIRS,
  GATEWAY_UNITS,
  type GatewayElement,
} from "./gateway-layout";
import "./gateway.css";

export type GatewayTagVariant = "solid" | "ink";

function StaticTag({
  variant,
  autoAbyss,
  children,
}: {
  variant: GatewayTagVariant;
  autoAbyss?: boolean;
  children: string;
}) {
  // Sun voice, like MeyAvatar's board: every tag is orange, solid or ink.
  // Auto-completed failure (abyss) wears the solid tag with black ink,
  // mirroring the app's cssVars override.
  const SUN_ACCENT = GATEWAY_EMBLEMS.sun.accent;
  return (
    <span
      className={`gw-tag gw-tag--${variant} gw-tag--sm`}
      style={{ "--gw-tag-accent": SUN_ACCENT, ...(autoAbyss ? { color: "#1a0b0b" } : {}) } as CSSProperties}
    >
      {children}
    </span>
  );
}

function StaticEye({
  element,
  bottomTag,
}: {
  element: GatewayElement;
  bottomTag?: { title: string; done: boolean; autoAbyss?: boolean };
}) {
  const spec = GATEWAY_EMBLEMS[element];
  const [, , ,] = GATEWAY_SHARED_VIEW_BOX.split(" ").map(Number);
  const [, ty] = spec.tightViewBox.split(" ").map(Number);
  const [vbx, vby, vbw, vbh] = spec.viewBox.split(" ").map(Number);
  const baseline = GATEWAY_TAG_BASELINE[element];
  // Tag slots mirror MeyEye: white center x=0, white bottom edge y=59.
  // --gw-tag-unit is 150px (~2/3 of the kit's 222px default): operator-sized
  // tags at ~2/3 of the Transcend page's tag type. Ratios stay kit-exact.
  const tagVars = {
    "--gw-tag-left": `${((0 - vbx) / vbw) * 100}%`,
    "--gw-tag-top": `${((ty - vby) / vbh) * 100}%`,
    "--gw-tag-bottom": `${baseline.bottom}%`,
    "--gw-tag-unit": "150px",
  } as CSSProperties;
  // Living pupil + blink, exactly like the kit's MeyEye (wander-only here:
  // the kiosk has no pointer, so this is always the kit's idle behaviour).
  // Same-element eyes share a gaze channel; the board seats twelve distinct
  // elements, so each eye runs its own cycle.
  const { wrapRef, pupilRef, blinkClass, blinkDelay } = useLivingEye(
    element,
    { frame: spec.viewBox, pupil: GATEWAY_PUPIL },
    true,
  );

  return (
    <div ref={wrapRef} className="gw-eye" style={{ aspectRatio: `${vbw} / ${vbh}`, ...tagVars }}>
      <BlinkStyle id={blinkClass} delay={blinkDelay} />
      <svg viewBox={spec.viewBox} width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* No fillRule: surrounds are nonzero unions like MeyEye's. evenodd
            punches the overlap out (it collapsed the sun into a triangle). */}
        <path d={spec.shape} fill={spec.accent} fillRule="nonzero" />
        <g className={blinkClass}>
          <path d={GATEWAY_EYE_D} fill="#ffffff" />
        </g>
        <g className={blinkClass}>
          <g ref={pupilRef}>
            <circle cx={GATEWAY_PUPIL.cx} cy={GATEWAY_PUPIL.cy} r={GATEWAY_PUPIL.r} fill="#030d07" />
          </g>
        </g>
      </svg>
      {bottomTag != null && (
        <span className="gw-eye__tag gw-eye__tag--bottom" aria-hidden="true">
          <StaticTag variant={bottomTag.done ? "solid" : "ink"} autoAbyss={bottomTag.autoAbyss}>
            {bottomTag.title}
          </StaticTag>
        </span>
      )}
    </div>
  );
}

export function StaticGateway({
  label = "Transcend — the Mey gateway",
  tags,
}: {
  label?: string;
  tags?: (element: GatewayElement) => { title: string; done: boolean; autoAbyss?: boolean } | undefined;
}) {
  const { x: bx, y: by, w: bw, h: bh } = GATEWAY_UNITS;
  const rootRef = useRef<HTMLDivElement>(null);

  // Pair separation — same as the kit: reset to centered, measure the true
  // overlap, ease each pair apart only as far as a 10px gap needs.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !tags) return;
    const pairs: Array<{ leftSeat: HTMLElement; rightSeat: HTMLElement; left: HTMLElement; right: HTMLElement }> = [];
    for (const [leftId, rightId] of GATEWAY_TAG_PAIRS) {
      const leftSeat = root.querySelector(`[data-gw-seat="${leftId}"]`);
      const rightSeat = root.querySelector(`[data-gw-seat="${rightId}"]`);
      if (!(leftSeat instanceof HTMLElement) || !(rightSeat instanceof HTMLElement)) continue;
      const leftTag = leftSeat.querySelector(".gw-eye__tag--bottom");
      const rightTag = rightSeat.querySelector(".gw-eye__tag--bottom");
      if (!(leftTag instanceof HTMLElement) || !(rightTag instanceof HTMLElement)) continue;
      pairs.push({ leftSeat, rightSeat, left: leftTag, right: rightTag });
    }
    const separate = () => {
      for (const { leftSeat, rightSeat } of pairs) {
        leftSeat.style.setProperty("--gw-tag-shift", "0px");
        rightSeat.style.setProperty("--gw-tag-shift", "0px");
      }
      for (const { leftSeat, rightSeat, left, right } of pairs) {
        const lr = left.getBoundingClientRect();
        const rr = right.getBoundingClientRect();
        const shift = Math.max(0, (lr.right - rr.left + GATEWAY_TAG_GAP_PX) / 2);
        leftSeat.style.setProperty("--gw-tag-shift", `${-shift}px`);
        rightSeat.style.setProperty("--gw-tag-shift", `${shift}px`);
      }
    };
    separate();
    const ro = new ResizeObserver(separate);
    ro.observe(root);
    for (const { left, right } of pairs) {
      ro.observe(left);
      ro.observe(right);
    }
    // Tags measure differently once webfonts land; re-separate then, like the kit.
    let cancelled = false;
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    fonts?.ready.then(() => {
      if (!cancelled) separate();
    });
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [tags]);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      className="gw-board"
      style={{ aspectRatio: `${bw} / ${bh}` }}
    >
      {GATEWAY_ORDER.map((element) => {
        const p = GATEWAY_POSITIONS[element];
        const tag = tags?.(element);
        return (
          <div
            key={element}
            data-gw-seat={element}
            className="gw-seat"
            style={{
              left: `${((p.x - bx) / bw) * 100}%`,
              top: `${((p.y - by) / bh) * 100}%`,
              width: `${GATEWAY_ITEM_W_PCT}%`,
              aspectRatio: GATEWAY_FRAME_ASPECT,
            }}
          >
            <StaticEye
              element={element}
              bottomTag={tag ? { title: tag.title, done: tag.done, autoAbyss: tag.autoAbyss } : undefined}
            />
          </div>
        );
      })}
    </div>
  );
}
