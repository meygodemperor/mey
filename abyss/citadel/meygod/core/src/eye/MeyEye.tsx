"use client";

/**
 * MeyEye — the generic watchful eye. HeroEye mechanics, any sigil brand.
 *
 * - Solid mastered eye (no hole) + pupil roaming on top — never reveals
 *   page background (canonical bases are built this way; positions locked).
 * - Pupil follow: shared single-pointermove gaze manager, rAF-coalesced,
 *   direct DOM transform (no React re-render in the hot path).
 * - Blink: whole eye+pupil scaleY every ~4.6s, randomized per instance.
 * - Float + glow optional. Reduced-motion always respected.
 */
import { useEffect, useId, useRef, useState } from "react";
import { clampScale, hashChannel, subscribeGaze } from "./gaze";
import { EYE_BRANDS, type MeyEyeBrand } from "./brands";
import { getBrand } from "../brands";
import { useMeyBrand } from "../components/MeyBrandProvider";

export type { MeyEyeBrand };

export interface MeyEyeProps {
  brand?: MeyEyeBrand;
  size?: number;
  fluid?: boolean;
  /** surround (sigil) fill override; defaults to brand accent */
  accent?: string;
  /** pupil fill override */
  pupilFill?: string;
  /** drop-shadow glow color; false disables */
  glow?: string | false;
  blink?: boolean;
  /** personality bob — explicit opt-in (default off). */
  float?: boolean;
  /** body motion: "full" bobs + leans into the stare (explicit opt-in);
   * "still" freezes the body while the pupil stays alive. Default "still". */
  bodyMotion?: "full" | "still";
  /** die-cut sticker outline: a white margin inside a thick black keyline
   * hugging the union silhouette. The keyline geometry is ALWAYS computed
   * from the eye's rendered width — it can never be set by hand. Pass an
   * object only to override the white fill / black edge colors. When
   * omitted, the active enterprise brand's `eye.sticker` default applies
   * (e.g. MeyGod). */
  sticker?: boolean | { fill?: string; edge?: string };
  motion?: "auto" | "full" | "off";
  /** Pupil gaze — follow the pointer. Independent of `motion`: a still eye can
   * still watch. Default true; set false to freeze the gaze. */
  gaze?: boolean;
  label?: string;
}

function nest(wraps: string[], inner: React.ReactNode, key: string): React.ReactNode {
  let node = inner;
  for (let i = wraps.length - 1; i >= 0; i--) {
    node = <g key={`${key}-${i}`} transform={wraps[i]}>{node}</g>;
  }
  // Empty wraps would return the bare inner node keyless inside a keyed
  // list (React "unique key" warning) — wrap it so every child is keyed.
  if (wraps.length === 0) node = <g key={key}>{node}</g>;
  return node;
}

/* Sticker geometry — computed per rendered size, not a fixed unit constant.
 * The black keyline is a fraction of the eye's on-screen WIDTH, floored so tiny
 * nav sigils keep a visible band and capped so hero-sized eyes don't turn into
 * a slab. Drawn with non-scaling-stroke, so the numbers are exact CSS px. */
const STICKER_RATIO = 0.05; // black band ≈ 5% of eye width
const STICKER_MIN_PX = 1.5;
const STICKER_MAX_PX = 18;
const STICKER_WHITE_RATIO = 0.5; // white margin is half the black band
const clampStickerPx = (v: number) => Math.min(STICKER_MAX_PX, Math.max(STICKER_MIN_PX, v));

export function MeyEye({
  brand = "cult",
  size = 220,
  fluid = false,
  accent,
  pupilFill = "#030d07",
  glow,
  blink = true,
  float = false,
  bodyMotion = "still",
  sticker,
  motion = "auto",
  gaze = true,
  label,
}: MeyEyeProps) {
  const spec = EYE_BRANDS[brand];
  // Resolve the sticker skin: explicit prop > active brand default > off.
  const activeVariant = useMeyBrand();
  const variantSticker = activeVariant ? getBrand(activeVariant).eye?.sticker : undefined;
  const stickerResolved = sticker ?? variantSticker ?? false;
  const wrapRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const pupilScaleRef = useRef<SVGGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const blinkId = `mey-blink-${uid}`;

  const motionOff = motion === "off";

  // Rendered width (css px) — drives the size-relative sticker geometry below.
  const [pxW, setPxW] = useState(fluid ? 0 : size);

  useEffect(() => {
    if (!gaze) return;
    let raf = 0;
    let last = performance.now();
    let pending: { clientX: number; clientY: number; scale: number; shiverUntil: number } | null = null;
    // eased pupil offset (viewBox units) — standby glides, follow tracks.
    // scale eases too: size breathes instead of popping on every glance.
    let cur: { x: number; y: number } | null = null;
    let curScale = 1;
    let scaleInit = false;
    let wandering = true;
    let lastKey = "";
    let lastScale = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const wrap = wrapRef.current;
      const pupil = pupilRef.current;
      const scaler = pupilScaleRef.current;
      if (!wrap || !pupil || !pending) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = wrap.getBoundingClientRect();
      const pxPerUnit = r.width / spec.vbWidth;
      // pupil rest center in final (rendered viewBox) coords
      const cx = r.left + spec.pupil.cx * pxPerUnit;
      const cy = r.top + spec.pupil.cy * pxPerUnit;
      const dx = (pending.clientX - cx) / pxPerUnit;
      const dy = (pending.clientY - cy) / pxPerUnit;
      const dist = Math.hypot(dx, dy) || 1;
      // small pupil, long leash: travel range grows as the pupil shrinks
      // (0.72 → ~1.4×, 1.0 → 1×), clamped so it never leaves the eye
      const leash = Math.min(1.4, Math.max(0.85, 1 / curScale));
      const s = Math.min(1, (spec.maxTravel * leash) / dist);
      let jx = 0;
      let jy = 0;
      const shivering = Date.now() < pending.shiverUntil;
      if (shivering) {
        // startle shiver: fresh random jitter every frame until window ends
        jx = (Math.random() - 0.5) * 3;
        jy = (Math.random() - 0.5) * 3;
      }
      const tx = dx * s + jx;
      const ty = dy * s + jy;
      if (!cur) {
        cur = { x: tx, y: ty }; // snap on first frame, glide after
      } else {
        // standby: slow visible glide (~0.5–1s per glance);
        // follow: near-instant tracking so the stare stays locked
        const rate = wandering ? 2.5 : 20;
        const k = Math.min(1, dt * rate);
        cur = { x: cur.x + (tx - cur.x) * k, y: cur.y + (ty - cur.y) * k };
      }
      const key = `${cur.x.toFixed(1)},${cur.y.toFixed(1)}`;
      if (shivering || key !== lastKey) {
        lastKey = key;
        pupil.setAttribute("transform", `translate(${cur.x.toFixed(1)},${cur.y.toFixed(1)})`);
      }
      if (scaler) {
        const target = clampScale(pending.scale);
        if (!scaleInit) {
          curScale = target; // snap on first frame, breathe after
          scaleInit = true;
        } else {
          // slow breathe toward the glance's size — visible drift, never a pop
          curScale += (target - curScale) * Math.min(1, dt * 2);
        }
        if (Math.abs(curScale - lastScale) > 0.0005) {
          lastScale = curScale;
          const pcx = spec.pupil.cx;
          const pcy = spec.pupil.cy;
          scaler.setAttribute(
            "transform",
            `translate(${pcx},${pcy}) scale(${curScale.toFixed(3)}) translate(${-pcx},${-pcy})`,
          );
        }
      }
    };
    const unsub = subscribeGaze(brand, (g) => {
      wandering = g.wandering;
      pending = {
        clientX: g.clientX,
        clientY: g.clientY,
        scale: clampScale(g.scale),
        shiverUntil: g.startleAt,
      };
      // wander pose carries normalized coords only; synthesize a target
      if (g.wandering) {
        const wrap = wrapRef.current;
        if (wrap) {
          const r = wrap.getBoundingClientRect();
          pending = {
            ...pending,
            clientX: r.left + r.width / 2 + g.x * r.width,
            clientY: r.top + r.height / 2 + g.y * r.height,
          };
        }
      }
    });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, [gaze, brand, spec.vbWidth, spec.maxTravel, spec.pupil.cx, spec.pupil.cy]);

  // personality bob: layered hover + spring impulses on saccades/startles.
  // Replaces the old fixed-sine CSS float (perfectly periodic = robotic).
  // Phases derive from the brand hash — same brand, same loop.
  useEffect(() => {
    if (motionOff || !float || bodyMotion !== "full") return;
    let raf = 0;
    const t0 = performance.now() + hashChannel(`t0:${brand}`) * 6000;
    const p1 = hashChannel(`p1:${brand}`) * Math.PI * 2;
    const p2 = hashChannel(`p2:${brand}`) * Math.PI * 2;
    const p3 = hashChannel(`p3:${brand}`) * Math.PI * 2;
    let y = 0;
    let vy = 0;
    let x = 0;
    let vx = 0;
    let last = performance.now();
    let lastHop = -1;
    let startle = false;
    let wandering = true;
    let gx = 0;
    let gy = 0;
    // focus blend 0 (idle character) → 1 (locked-on stare); eased every frame
    // so entering/leaving follow is a transition, never a step.
    let focus = 0;
    const unsub = subscribeGaze(brand, (g) => {
      if (g.reduced) return;
      if (g.hopId !== lastHop) {
        lastHop = g.hopId;
        vy -= 28; // nod at whatever it just glanced at
      }
      startle = Date.now() < g.startleAt;
      wandering = g.wandering;
      gx = g.x;
      gy = g.y;
    });
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      // ease toward locked-on stare or idle buoyancy
      focus += ((wandering ? 0 : 1) - focus) * Math.min(1, dt * 6);
      // idle: full character. focus: stare + snap + only light breathing.
      const bobAmp = (1 - focus) + focus * 0.06;
      const hover =
        (Math.sin((t * Math.PI * 2) / 6) * 6 +
          Math.sin((t * Math.PI * 2) / 11 + p1) * 4 +
          Math.sin((t * Math.PI * 2) / 1.7 + p2) * (startle ? 2.4 : 0.8)) *
        bobAmp;
      // lean into the focus while following, then snap: stiffer spring
      const leanX = (wandering ? 0 : gx * 7) * focus;
      const leanY = (wandering ? 0 : gy * 5) * focus;
      const lift = startle ? 6 : focus * -2;
      const targetY = hover + lift + leanY;
      const targetX = leanX;
      const k = 60 + focus * 90;
      const d = 12 + focus * 8;
      vy += ((targetY - y) * k - vy * d) * dt;
      y += vy * dt;
      vx += ((targetX - x) * k - vx * d) * dt;
      x += vx * dt;
      const rot =
        (Math.sin((t * Math.PI * 2) / 9 + p3) * 1.5 + vy * 0.02 + vx * 0.01) *
        (1 - focus * 0.7);
      const el = wrapRef.current;
      if (el)
        el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)`;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
      if (wrapRef.current) wrapRef.current.style.transform = "";
    };
  }, [motionOff, float, bodyMotion, brand]);
  // saccade punctuation: restart the blink cycle on blink bursts
  const blinkSeen = useRef(0);
  useEffect(() => {
    if (motionOff || !blink) return;
    const unsub = subscribeGaze(brand, (g) => {
      if (g.reduced || g.blinkAt === blinkSeen.current) return;
      blinkSeen.current = g.blinkAt;
      const wrap = wrapRef.current;
      if (!wrap) return;
      wrap.querySelectorAll(`.${blinkId}`).forEach((n) => {
        const el = n as HTMLElement;
        el.style.animation = "none";
        void el.offsetWidth;
        el.style.animation = "";
      });
    });
    return unsub;
  }, [motionOff, blink, blinkId, brand]);

  // Track the eye's rendered width so the sticker keyline is computed against
  // real on-screen size rather than a fixed unit constant.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      setPxW(w > 0 ? w : fluid ? 0 : size);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fluid, size]);

  // Blink loop offset per brand — same brand, same loop.
  const blinkDelay = (hashChannel(`blink:${brand}`) * 4.6).toFixed(2);

  const surroundFill = accent ?? spec.accent;
  const glowColor = glow === false ? null : (glow ?? surroundFill);
  const blinkClass = blink && !motionOff ? blinkId : undefined;

  // Sticker outline: the static art rendered twice beneath — black
  // round-join shell, then white round-join shell. Round linejoins give
  // rounded outer corners with zero blur; solid fills fuse interior seams
  // into one silhouette. The pupil is excluded (it roams; a static copy
  // would fringe). Static instances raster once; keep off animated eyes.
  //
  // Thickness is COMPUTED from the eye's rendered width so the die-cut keyline
  // reads right at every size — a floor for tiny nav sigils, a cap for hero
  // eyes. The target band is px, converted into THIS brand's viewBox units
  // (variants range from ~208 to ~985 viewBox units wide, so a raw unit value
  // would render 4x thicker on the small ones).
  const stickerOpts = stickerResolved === true ? {} : (stickerResolved || {});
  const stickerBasePx = pxW > 0 ? pxW : fluid ? 220 : size;
  const stickerBlackPx = clampStickerPx(stickerBasePx * STICKER_RATIO);
  const stickerWhitePx = stickerBlackPx * STICKER_WHITE_RATIO;
  const unitsPerPx = spec.vbWidth / stickerBasePx;
  const stickerBlackUnits = stickerBlackPx * unitsPerPx;
  const stickerWhiteUnits = stickerWhitePx * unitsPerPx;
  const stickerFill = stickerOpts.fill ?? "#ffffff";
  const stickerEdge = stickerOpts.edge ?? "#1a0b0b";
  const stickerOn = stickerResolved !== false;

  // Pupil renders at final viewBox coords (transforms baked into PUPIL by
  // the generator) at TOP LEVEL — never inside outerWrap (that would
  // double-apply the master offset). Surround/eye paths keep raw local
  // coords inside the mastered wrappers. Eye and pupil blink in sync via
  // the shared per-instance blink class, each around its own center.

  const renderStatic = (sFill: string, eFill: string) => (
    <>
      {spec.surrounds.map((s, i) => nest(s.wraps, <path d={s.d} fill={sFill} />, `s${i}`))}
      {nest(
        spec.eyeWraps,
        <path d={spec.eyeD} fill={eFill} className={blinkClass} />,
        "eye",
      )}
    </>
  );

  const art = renderStatic(surroundFill, "#ffffff");

  return (
    <div
      ref={wrapRef}
      style={fluid ? { width: "100%", aspectRatio: "1" } : { width: size, height: size }}
      role="img"
      aria-label={label ?? `Mey${brand[0].toUpperCase()}${brand.slice(1)} watchful eye`}
    >
      <svg
        viewBox={spec.viewBox}
        width={fluid ? "100%" : size}
        height={fluid ? "100%" : size}
        style={{
          overflow: "visible",
          ...(glowColor && !motionOff
            ? { filter: `drop-shadow(0 0 18px ${glowColor}66)` }
            : {}),
        }}
      >
        {stickerOn && (
          <g
            fill={stickerEdge}
            stroke={stickerEdge}
            strokeWidth={(stickerBlackUnits + stickerWhiteUnits) * 2}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {renderStatic(stickerEdge, stickerEdge)}
          </g>
        )}
        {stickerOn && (
          <g
            fill={stickerFill}
            stroke={stickerFill}
            strokeWidth={stickerWhiteUnits * 2}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {renderStatic(stickerFill, stickerFill)}
          </g>
        )}
        {art}
        {/* Blink lives on this ancestor ONLY. Never put a CSS-animated class
            on the same element as a setAttribute transform — the animation
            would override the attribute and freeze pupil movement. */}
        <g className={blinkClass}>
          <g ref={pupilRef} style={{ transition: "transform 0.12s ease-out" }}>
            <g ref={pupilScaleRef} style={{ transition: "transform 0.3s ease" }}>
              <circle cx={spec.pupil.cx} cy={spec.pupil.cy} r={spec.pupil.r} fill={pupilFill} />
            </g>
          </g>
        </g>
      </svg>
      <style>{`.${blinkId} { transform-box: fill-box; transform-origin: center; animation: ${blinkId} 4.6s infinite; animation-delay: -${blinkDelay}s; }
        @keyframes ${blinkId} { 0%, 93%, 100% { transform: scaleY(1); } 95%, 96% { transform: scaleY(0.08); } }
        @media (prefers-reduced-motion: reduce) { .${blinkId} { animation: none; } }`}</style>
    </div>
  );
}
