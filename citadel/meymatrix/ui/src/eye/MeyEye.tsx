"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { MeyCoreElement } from "../elements";
import { isMeyCoreElement } from "../elements";
import { emblemSpec, viewportForEye } from "../emblems";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { MeyEyeElementProvider } from "./context";
import { hashElement, subscribeGaze } from "./gaze";
import "./eye.css";

/**
 * centerPupil pupil-diameter fraction: in pupil-centered mode every
 * element's pupil renders at exactly this fraction of the box width
 * (the emblem scales by pupil, not by frame). Named so tests can pin
 * all elements to the same fraction instead of re-deriving a literal.
 */
export const CENTER_PUPIL_DIAMETER_FRACTION = 0.31;

/** Mix a #rrggbb colour toward black/white by `amt` (0..1) — foil shades
 * are derived from the element's own accent so the sweep rides its hue. */
function mixHex(hex: string, target: readonly [number, number, number], amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  const mixed = c.map((v, i) => Math.round(v + (target[i] - v) * amt));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const shadeBlack = (hex: string, amt: number) => mixHex(hex, [0, 0, 0], amt);
const shadeWhite = (hex: string, amt: number) => mixHex(hex, [255, 255, 255], amt);

/**
 * Dead space below the drawn frame's bottom edge in a square
 * pupil-centered box, as a fraction of box width — the generic term
 * `--eye-dead-below` carries so containers can tuck content under the
 * emblem (e.g. the MeyMandalaTabs card title) without per-element CSS.
 * `0.5 - (1 - pupilY) * frameRatio`: half the box below the pupil
 * center, minus the pupil-center-to-frame-bottom span. Negative means
 * the frame bottom overflows the box (tall surrounds). This is the
 * term the mandala card's generic title anchoring already used; the
 * var just lets it reach elements the old per-element hacks covered.
 */
export function eyeDeadBelowFraction(element: MeyCoreElement, crop: boolean): number {
  const spec = emblemSpec(element);
  const frame = crop ? spec.tightViewBox : spec.viewBox;
  const [, vby, vbw, vbh] = frame.split(" ").map(Number);
  const pupilY = (spec.pupil.cy - vby) / vbh;
  return 0.5 - (1 - pupilY) * (vbh / vbw);
}

/** Responsive eye width in px — missing breakpoints inherit downward. */
export interface MeyEyeSize {
  base?: number;
  sm?: number;
  md?: number;
  lg?: number;
}

export interface MeyEyeProps {
  /** The element to render. Falls back to the MeyProvider default. */
  element?: MeyCoreElement;
  /** Eye width in px — uniform across all thirteen geometry elements. Height follows
   * aspect. An object sizes per breakpoint (missing inherit downward);
   * omitted inherits an ancestor's --eye-w* vars (e.g. the nav). */
  size?: number | MeyEyeSize;
  /** Fill the parent width instead of a fixed size. */
  fluid?: boolean;
  /** Static mark: no follow, no blink, fixed pupil. Default off. */
  emblem?: boolean;
  /** Crop to this element's own tight bounding box instead of the shared
   * canvas — removes the maximum-canvas margin for hero / standalone use.
   * Default off (gateway/axial rely on the shared frame). */
  crop?: boolean;
  /** Center the pupil in the eye's box, at a fixed pupil size. The
   * emblem (crop frame or shared) is scaled so the pupil's diameter is
   * CENTER_PUPIL_DIAMETER_FRACTION (31%) of the box width on every
   * element, and translated so the
   * pupil's rest center lands exactly on the box center — every
   * element's pupil and eye-white render at the same size on the same
   * point, whatever its surround does, with no shared-frame dead
   * space. The box aspect becomes square unless `style` overrides it;
   * size the container (size/fluid + the box height it implies) for
   * the area the pupil should center in. */
  centerPupil?: boolean;
  /** Surround fill override. Falls back to the element's hand-authored accent. */
  accent?: string;
  /** Holographic foil over the surround, in the element's own accent
   * shades (repeating metallic band + specular sweep + vignette).
   * Default: on for exchange (MeyBit), off for every other element —
   * pass `foil` to opt any eye in or out. Ignored with an explicit
   * `accent` override (solid) and on multi-part surrounds. */
  foil?: boolean;
  /** Per-part fills for a multi-part surround, keyed by part name (e.g.
   * `{ scissors: "#6610f2", comb: "#ff2d4b" }`). Missing parts fall back to
   * `accent`. Ignored by single-shape elements. */
  partFills?: Record<string, string>;
  /** Eye (sclera) fill. Defaults to white. */
  eyeFill?: string;
  /** Glow color for the surround (drop-shadow). Omitted = no glow. */
  glow?: string | false;
  /** Optional tag box anchored over the eye's top rim. Use `<MeyEyeTag>` for
   * the theme-aware box, or pass any node. The slot straddles the tight
   * emblem edge and is presentational (the eye's `label` is the accessible
   * name). */
  topTag?: ReactNode;
  /** Optional tag box anchored over the eye's bottom rim. */
  bottomTag?: ReactNode;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** MeyEye — the living eye. Solid mastered eye, pupil roaming on top. */
export function MeyEye({
  element: elementProp,
  size = 222,
  fluid = false,
  emblem = false,
  crop = false,
  centerPupil = false,
  accent,
  foil: foilProp,
  partFills,
  eyeFill,
  glow,
  topTag,
  bottomTag,
  label,
  className,
  style,
}: MeyEyeProps) {
  const ctx = useMeyElement();
  const element = resolveMeyElement(elementProp, ctx, "MeyEye");
  if (!isMeyCoreElement(element)) {
    throw new Error(`MeyEye: "${element}" is a wordmark-only element — no eye geometry.`);
  }
  const spec = emblemSpec(element);
  const fill = accent ?? spec.accent;
  // Holographic foil (cards-css "gold" recipe adapted to SVG, in the
  // element's own accent shades) — a repeating metallic band base that
  // drifts along its axis one full period per loop (seamless), a soft
  // specular sweep band travelling top→bottom with the band parked
  // off-shape at both ends (seamless restart), and a static edge
  // vignette for minted depth. The hue stays the element's accent
  // throughout. Default on for exchange only; an explicit `accent`
  // override paints solid. SMIL carries the motion; reduced-motion
  // freezes both drifts (effect lands after mount, SSR markup stable).
  const foil = (foilProp ?? element === "exchange") && !accent && !spec.parts;
  const foilShades = foil
    ? {
        deep: shadeBlack(fill, 0.26),
        mid: shadeBlack(fill, 0.12),
        light: shadeWhite(fill, 0.42),
        sheen: shadeWhite(fill, 0.72),
        sheenCore: shadeWhite(fill, 0.88),
      }
    : null;
  const foilId = `mey-foil-${element}`;
  const [foilStill, setFoilStill] = useState(false);
  useEffect(() => {
    if (!foil) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setFoilStill(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFoilStill(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [foil]);
  const glowVar =
    glow ? ({ "--mey-eye-glow": `drop-shadow(0 0 12px ${glow})` } as CSSProperties) : undefined;
  const frame = crop ? spec.tightViewBox : spec.viewBox;
  const [vbx, vby, vbw, vbh] = frame.split(" ").map(Number);
  // Tag slots key off the eye white, not the surround. The white is shared
  // geometry — same path, origin-placed, in every frame — so the pupil center
  // (x = 0) and the white's bottom edge are constants in viewBox units.
  // Top tags ride the tight rim; bottom tags hang under the white and may
  // overlap the surround. Every eye shares the anchors, so same-row tags
  // sit level by construction.
  const EYE_WHITE_CX = 0;
  const EYE_WHITE_BOTTOM = 59;
  // Tag slots anchor to the emblem's tight box, not the shared frame. The
  // tight box maps to a sub-rectangle of whatever frame the SVG is using.
  const [, ty] = spec.tightViewBox.split(" ").map(Number);
  const tagVars = topTag != null || bottomTag != null
    ? ({
        "--eye-tag-left": `${((EYE_WHITE_CX - vbx) / vbw) * 100}%`,
        "--eye-tag-top": `${((ty - vby) / vbh) * 100}%`,
        "--eye-tag-bottom": `${((vby + vbh - EYE_WHITE_BOTTOM) / vbh) * 100}%`,
      } as CSSProperties)
    : undefined;
  // Tag type scales with the EYE width (`size`), not the frame: `size` is
  // eye px by construction (`viewportForEye` inverts it), while the frame —
  // and the container — varies with crop. Fluid/object sizes leave the var
  // unset and tags fall back to container scaling.
  const eyeUnit =
    typeof size === "number" ? ({ "--eye-unit": `${size}px` } as CSSProperties) : undefined;
  // Fixed number → exact legacy behavior (aspect-adjusted inline width),
  // vars seeded uniformly so breakpoints agree. Object → per-breakpoint
  // vars, width from eye.css. fluid → full-bleed, vars untouched.
  const pxWidth = typeof size === "number" ? viewportForEye(frame, size) : undefined;
  const responsiveVars =
    size !== undefined && typeof size !== "number"
      ? (Object.fromEntries(
          Object.entries(size)
            .filter(([, v]) => v !== undefined)
            .map(([bp, v]) => [
              bp === "base" ? "--eye-w" : `--eye-w-${bp}`,
              `${viewportForEye(frame, v as number)}px`,
            ]),
        ) as CSSProperties)
      : undefined;

  const wrapRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  // Deterministic per element (not useId): client-only branches above
  // the eyes shift useId counters between server and client trees,
  // which mismatched hydration. Same-element eyes share the class
  // safely — the blink effect queries scoped to this eye's root.
  const blinkId = `mey-blink-${element}`;
  const blinkClass = emblem ? undefined : blinkId;
  // Per-element loop phase: same element shares blink rhythm, different
  // elements land at different points in the cycle. Negative delay starts
  // mid-cycle — no waiting, no mount-time lockstep.
  const blinkDelay = emblem ? "0s" : `-${(hashElement(element) * 4.6).toFixed(2)}s`;
  const blinkSeen = useRef(0);

  const maxTravel = spec.pupil.r * 0.16;

  useEffect(() => {
    if (emblem) {
      // Static marks sit at rest: toggling living → emblem must not leave
      // the pupil stranded at its last gaze offset.
      pupilRef.current?.setAttribute("transform", "translate(0,0)");
      return;
    }
    let raf = 0;
    let last = performance.now();
    let pending: { clientX: number; clientY: number; wandering: boolean } | null = null;
    let cur: { x: number; y: number } | null = null;
    let wandering = true;
    /* Cached geometry: reading getBoundingClientRect every frame per eye
     * forces layout across every living eye on the page (12+ loops), so
     * gaze lagged whenever the main thread was busy while transform-only
     * CSS (sunbeams) coasted on the compositor. The rect only changes on
     * resize/scroll — cache it, refresh on those, and skip the DOM write
     * when the rounded offset hasn't moved. */
    let rectCache: { left: number; top: number; width: number; height: number } | null = null;
    let lastApplied = "";
    const refreshRect = () => {
      const wrap = wrapRef.current;
      if (!wrap) return null;
      const r = wrap.getBoundingClientRect();
      rectCache = { left: r.left, top: r.top, width: r.width, height: r.height };
      return rectCache;
    };
    const invalidateRect = () => {
      rectCache = null;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const pupil = pupilRef.current;
      if (!pupil || !pending) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = rectCache ?? refreshRect();
      if (!r) return;
      const pxPerUnit = r.width / vbw;
      // A not-yet-laid-out eye (width 0) would divide by zero below and poison
      // the pupil with NaN. Skip this frame; the next sized frame recovers.
      if (!(pxPerUnit > 0) || !Number.isFinite(pxPerUnit)) return;
      const cx = r.left + (spec.pupil.cx - vbx) * pxPerUnit;
      const cy = r.top + (spec.pupil.cy - vby) * pxPerUnit;
      const dx = (pending.clientX - cx) / pxPerUnit;
      const dy = (pending.clientY - cy) / pxPerUnit;
      const dist = Math.hypot(dx, dy) || 1;
      const s = Math.min(1, maxTravel / dist);
      const tx = dx * s;
      const ty = dy * s;
      if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
      if (!cur || !Number.isFinite(cur.x) || !Number.isFinite(cur.y)) {
        cur = { x: tx, y: ty };
      } else {
        const rate = wandering ? 2.5 : 20;
        const k = Math.min(1, dt * rate);
        cur = { x: cur.x + (tx - cur.x) * k, y: cur.y + (ty - cur.y) * k };
      }
      const applied = `translate(${cur.x.toFixed(1)},${cur.y.toFixed(1)})`;
      if (applied !== lastApplied) {
        lastApplied = applied;
        pupil.setAttribute("transform", applied);
      }
    };
    // Geometry changes only here: viewport resize, or any scroll (capture
    // phase catches nested scrollers too). Passive, and only on change.
    window.addEventListener("resize", invalidateRect, { passive: true });
    window.addEventListener("scroll", invalidateRect, { passive: true, capture: true });
    const unsub = subscribeGaze(element, (g) => {
      wandering = g.wandering;
      if (g.wandering) {
        const r = rectCache ?? refreshRect();
        if (r) {
          pending = {
            clientX: r.left + r.width / 2 + g.x * r.width,
            clientY: r.top + r.height / 2 + g.y * r.height,
            wandering: true,
          };
        }
      } else {
        pending = { clientX: g.clientX, clientY: g.clientY, wandering: false };
      }
      if (g.blinkAt !== blinkSeen.current) {
        blinkSeen.current = g.blinkAt;
        const root = wrapRef.current;
        if (root) {
          root.querySelectorAll(`.${blinkId}`).forEach((n: Element) => {
            const el = n as HTMLElement;
            el.style.animation = "none";
            void el.offsetWidth;
            el.style.animation = "";
          });
        }
      }
    });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", invalidateRect);
      window.removeEventListener("scroll", invalidateRect, { capture: true });
      unsub();
    };
  }, [emblem, element, spec.pupil.cx, spec.pupil.cy, maxTravel, vbw, vbx, vby, blinkId]);

  // centerPupil: the pupil's rest center as fractions of the drawn frame.
  const pupilFrac = centerPupil
    ? { x: (spec.pupil.cx - vbx) / vbw, y: (spec.pupil.cy - vby) / vbh }
    : null;

  const artwork = (
    <>
      <svg viewBox={frame} width="100%" height="100%" style={{ overflow: "visible" }}>
        {foil && (
          <defs>
            <linearGradient
              id={`${foilId}-base`}
              gradientUnits="userSpaceOnUse"
              x1="-90"
              y1="-96"
              x2="90"
              y2="96"
              spreadMethod="repeat"
            >
              <stop offset="0" stopColor={foilShades!.deep} />
              <stop offset="0.27" stopColor={foilShades!.mid} />
              <stop offset="0.45" stopColor={fill} />
              <stop offset="0.55" stopColor={foilShades!.light} />
              <stop offset="0.64" stopColor={fill} />
              <stop offset="0.82" stopColor={foilShades!.mid} />
              <stop offset="1" stopColor={foilShades!.deep} />
              {!foilStill && (
                <animateTransform
                  attributeName="gradientTransform"
                  type="translate"
                  values="0 0; 180 192"
                  dur="2.2s"
                  repeatCount="indefinite"
                />
              )}
            </linearGradient>
            <linearGradient
              id={`${foilId}-sheen`}
              gradientUnits="userSpaceOnUse"
              x1="-300"
              y1="-321"
              x2="300"
              y2="321"
            >
              <stop offset="0" stopColor={foilShades!.sheen} stopOpacity="0" />
              <stop offset="0.34" stopColor={foilShades!.sheen} stopOpacity="0" />
              <stop offset="0.46" stopColor={foilShades!.sheen} stopOpacity="0.9" />
              <stop offset="0.5" stopColor={foilShades!.sheenCore} stopOpacity="1" />
              <stop offset="0.54" stopColor={foilShades!.sheen} stopOpacity="0.9" />
              <stop offset="0.66" stopColor={foilShades!.sheen} stopOpacity="0" />
              <stop offset="1" stopColor={foilShades!.sheen} stopOpacity="0" />
              {!foilStill && (
                <animateTransform
                  attributeName="gradientTransform"
                  type="translate"
                  values="-260 -278; 260 278"
                  dur="6.6s"
                  repeatCount="indefinite"
                />
              )}
            </linearGradient>
            <radialGradient id={`${foilId}-vig`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="195">
              <stop offset="0" stopColor="#000000" stopOpacity="0" />
              <stop offset="0.55" stopColor="#000000" stopOpacity="0" />
              <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
            </radialGradient>
          </defs>
        )}
        {spec.parts ? (
          spec.parts.map((part) => (
            <path
              key={part.name}
              className="mey-eye-part"
              data-part={part.name}
              d={part.d}
              fill={partFills?.[part.name] ?? fill}
              fillRule="evenodd"
            />
          ))
        ) : (
          <>
            <path id="shape" d={spec.shape} fill={foil ? `url(#${foilId}-base)` : fill} />
            {foil && (
              <>
                <path
                  d={spec.shape}
                  fill={`url(#${foilId}-sheen)`}
                  opacity="0.5"
                  style={{ pointerEvents: "none" }}
                />
                <path
                  d={spec.shape}
                  fill={`url(#${foilId}-vig)`}
                  style={{ pointerEvents: "none" }}
                />
              </>
            )}
          </>
        )}
        <g className={blinkClass}>
          <path id="eye" d={spec.eye} fill={eyeFill ?? "#ffffff"} />
        </g>
        <g className={blinkClass}>
          <g ref={pupilRef}>
            <circle
              id="pupil"
              cx={spec.pupil.cx}
              cy={spec.pupil.cy}
              r={spec.pupil.r}
              fill="#030d07"
            />
          </g>
        </g>
      </svg>
      {topTag != null && (
        <span className="mey-eye__tag mey-eye__tag--top" aria-hidden="true">
          {topTag}
        </span>
      )}
      {bottomTag != null && (
        <span className="mey-eye__tag mey-eye__tag--bottom" aria-hidden="true">
          {bottomTag}
        </span>
      )}
    </>
  );

  return (
    <MeyEyeElementProvider value={element}>
      <div
        ref={wrapRef}
        className={["mey-eye", className].filter(Boolean).join(" ")}
        style={{
          ...(fluid
            ? { width: "100%" }
            : pxWidth !== undefined
              ? // Definite px width (max-width caps it): a percentage width
                // inside a shrink-to-fit wrapper resolves against an
                // indefinite size and collapses the eye to 0x0 (loop round 1).
                ({ width: `${pxWidth}px`, maxWidth: "100%", "--eye-w": `${pxWidth}px` } as CSSProperties)
              : {}),
          ...responsiveVars,
          aspectRatio: centerPupil ? "1 / 1" : `${vbw} / ${vbh}`,
          ...glowVar,
          ...tagVars,
          ...eyeUnit,
          ...(pupilFrac
            ? ({
                "--eye-pupil-x": pupilFrac.x.toFixed(4),
                "--eye-pupil-y": pupilFrac.y.toFixed(4),
                "--eye-frame-ratio": (vbh / vbw).toFixed(4),
                "--eye-dead-below": eyeDeadBelowFraction(element, crop).toFixed(4),
              } as CSSProperties)
            : {}),
          ...style,
        }}
        role="img"
        aria-label={label ?? (emblem ? `Mey${element} emblem` : `Mey${element} watchful eye`)}
      >
        {pupilFrac ? (
          <div
            className="mey-eye__pupil-centered"
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              // Scale by pupil, not emblem: pupil diameter =
              // CENTER_PUPIL_DIAMETER_FRACTION of box width, every element.
              width: `${((CENTER_PUPIL_DIAMETER_FRACTION * vbw) / (2 * spec.pupil.r)) * 100}%`,
              aspectRatio: `${vbw} / ${vbh}`,
              transform: `translate(${(-pupilFrac.x * 100).toFixed(4)}%, ${(-pupilFrac.y * 100).toFixed(4)}%)`,
            }}
          >
            {artwork}
          </div>
        ) : (
          artwork
        )}
        {!emblem && (
          <style>{`.${blinkId} { transform-box: fill-box; transform-origin: center; animation: ${blinkId} 4.6s infinite; animation-delay: ${blinkDelay}; }
        @keyframes ${blinkId} { 0%, 93%, 100% { transform: scaleY(1); } 95%, 96% { transform: scaleY(0.08); } }
        @media (prefers-reduced-motion: reduce) { .${blinkId} { animation: none; } }`}</style>
        )}
      </div>
    </MeyEyeElementProvider>
  );
}
