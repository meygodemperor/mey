"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyMode, themeVarsFor } from "../brand/MeyMode";
import "./mey-viewport.css";

export interface MeyViewportTransform {
  /** World-space x of the viewport centre, in px. */
  x: number;
  y: number;
  /** Zoom multiplier; 1 = world px to screen px. */
  scale: number;
}

export interface MeyViewportProps {
  /** Element brand — voices the grid/glow. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Controlled camera. Omit for an internal one. */
  transform?: MeyViewportTransform;
  /** Uncontrolled initial camera. */
  defaultTransform?: MeyViewportTransform;
  /** Camera callback — fires on every pan/zoom. */
  onTransformChange?: (t: MeyViewportTransform) => void;
  /** World content laid out in world px. */
  children?: ReactNode;
  /** Grid dots instead of lines. Default lines. */
  dots?: boolean;
  /** Fit-to-content control in the corner. Default on. */
  controls?: boolean;
  /** Double-click centres the camera. Default on. */
  centerOnClick?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyViewportImplProps extends MeyViewportProps {
  element: MeyElement;
}

const MIN_SCALE = 0.2;
const MAX_SCALE = 3;

/**
 * MeyViewport — the pan/zoom stage every editor canvas shares.
 *
 * Wheel zooms about the pointer, drag pans the world, double-click centres.
 * The wheel listener is non-passive (the page must never scroll behind an
 * editor — the document is the editor). The camera is controlled or internal
 * exactly like `MeyAxialNav`'s `value`/`defaultValue` split.
 */
export function MeyViewport(props: MeyViewportProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyViewport");
  const Impl = resolveMeyComponent<MeyViewportImplProps>(element, "MeyViewport", MeyViewportImpl);
  return <Impl {...props} element={element} />;
}

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

export function MeyViewportImpl({
  element,
  transform: transformProp,
  defaultTransform = { x: 0, y: 0, scale: 1 },
  onTransformChange,
  children,
  dots = false,
  controls = true,
  centerOnClick = true,
  label = "Viewport",
  className,
  style,
}: MeyViewportImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState<MeyViewportTransform>(defaultTransform);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const t = transformProp ?? inner;
  // Mirror the live transform so callbacks (wheel zoom) read a fresh value
  // without capturing a stale render closure.
  const tRef = useRef(t);
  tRef.current = t;
  const setT = useCallback(
    (next: MeyViewportTransform) => {
      if (transformProp === undefined) setInner(next);
      onTransformChange?.(next);
    },
    [transformProp, onTransformChange],
  );

  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const root = rootRef.current;
      if (!root) return;
      const r = root.getBoundingClientRect();
      const cx = clientX ?? r.left + r.width / 2;
      const cy = clientY ?? r.top + r.height / 2;
      const prev = tRef.current;
      const next = clampScale(prev.scale * factor);
      const k = next / prev.scale;
      // Offset of the pointer from the camera centre, in world units at the
      // old scale. Scaling about that point keeps the world point under the
      // pointer fixed on screen.
      const dx = cx - r.left - r.width / 2 - prev.x;
      const dy = cy - r.top - r.height / 2 - prev.y;
      setT({ x: prev.x - dx * (k - 1), y: prev.y - dy * (k - 1), scale: next });
    },
    [setT],
  );

  // Non-passive wheel: an editor viewport owns its scroll. `preventDefault`
  // here is the whole point — the document never scrolls.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAt(factor, e.clientX, e.clientY);
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { px: e.clientX, py: e.clientY, x: t.x, y: t.y };
    setDragging(true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragStart.current;
    if (!d) return;
    setT({ x: d.x + (e.clientX - d.px), y: d.y + (e.clientY - d.py), scale: t.scale });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStart.current = null;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Pointer already gone.
    }
  };

  const center = () => setT({ x: 0, y: 0, scale: 1 });

  const rootStyle: CSSProperties = {
    ...theme,
    ...({
      "--viewport-x": `${t.x}px`,
      "--viewport-y": `${t.y}px`,
      "--viewport-scale": `${t.scale}`,
    } as CSSProperties),
    ...style,
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      data-mey-viewport
      data-element={element}
      data-dragging={dragging || undefined}
      className={cn("mey-viewport", className)}
      style={rootStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={centerOnClick ? center : undefined}
    >
      <div aria-hidden className={cn("mey-viewport__grid", dots && "mey-viewport__grid--dots")} />
      <div className="mey-viewport__world" style={{ transformOrigin: "center center", transform: `translate(${t.x}px, ${t.y}px) scale(${t.scale})` }} ref={worldRef}>
        {children}
      </div>
      {controls && (
        <div className="mey-viewport__controls" role="group" aria-label="Viewport controls">
          <button type="button" onClick={() => zoomAt(1.25)} aria-label="Zoom in" title="Zoom in">
            +
          </button>
          <span className="mey-viewport__scale" aria-live="off">
            {Math.round(t.scale * 100)}%
          </span>
          <button type="button" onClick={() => zoomAt(1 / 1.25)} aria-label="Zoom out" title="Zoom out">
            −
          </button>
          <button type="button" onClick={center} aria-label="Centre" title="Centre (double-click also centres)">
            ⌖
          </button>
        </div>
      )}
    </div>
  );
}
