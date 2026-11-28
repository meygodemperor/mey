"use client";

import {
  useCallback,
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
import { MeyPane, type MeyPaneProps } from "./MeyPane";
import "./mey-workbench.css";

export interface MeyWorkbenchProps {
  /** Element brand — voices the frames. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Left rail: a pane (or undefined for none). */
  left?: MeyPaneProps;
  /** Right rail: a pane (or undefined for none). */
  right?: MeyPaneProps;
  /** Bottom bar: a pane (or undefined for none). */
  bottom?: MeyPaneProps;
  /** Center stage pane (no title bar by default — the stage is bare). */
  center?: MeyPaneProps;
  /** Left rail width in px (drag-resized after). Default 260. */
  leftWidth?: number;
  /** Right rail width in px (drag-resized after). Default 300. */
  rightWidth?: number;
  /** Bottom bar height in px (drag-resized after). Default 140. */
  bottomHeight?: number;
  /** Controlled rail sizes. */
  layout?: { left?: number; right?: number; bottom?: number };
  onLayoutChange?: (l: { left?: number; right?: number; bottom?: number }) => void;
  className?: string;
  style?: CSSProperties;
}

export interface MeyWorkbenchImplProps extends MeyWorkbenchProps {
  element: MeyElement;
}

/**
 * MeyWorkbench — the editor grid.
 *
 * Left rail | center stage | right rail, with an optional bottom bar across
 * all three. The rails drag-resize via a 4px handle; sizes persist through
 * the controlled `layout` prop (the app owns storage). The workbench itself
 * never scrolls — panes do.
 */
export function MeyWorkbench(props: MeyWorkbenchProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyWorkbench");
  const Impl = resolveMeyComponent<MeyWorkbenchImplProps>(element, "MeyWorkbench", MeyWorkbenchImpl);
  return <Impl {...props} element={element} />;
}

interface DragState {
  side: "left" | "right" | "bottom";
  startX: number;
  startY: number;
  startSize: number;
  sizeAt: (size: number) => void;
}

export function MeyWorkbenchImpl({
  element,
  left,
  right,
  bottom,
  center,
  leftWidth = 260,
  rightWidth = 300,
  bottomHeight = 140,
  layout,
  onLayoutChange,
  className,
  style,
}: MeyWorkbenchImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const [inner, setInner] = useState({ left: leftWidth, right: rightWidth, bottom: bottomHeight });
  const sizes = layout ?? inner;
  const dragRef = useRef<DragState | null>(null);

  const setSide = useCallback(
    (side: "left" | "right" | "bottom", size: number) => {
      if (layout === undefined) setInner((prev) => ({ ...prev, [side]: size }));
      onLayoutChange?.({ ...sizes, [side]: size });
    },
    [layout, onLayoutChange, sizes],
  );

  const onHandleDown = (side: DragState["side"]) => (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      side,
      startX: e.clientX,
      startY: e.clientY,
      startSize: side === "left" ? (sizes.left ?? leftWidth) : side === "right" ? (sizes.right ?? rightWidth) : (sizes.bottom ?? bottomHeight),
      sizeAt: (size: number) => setSide(side, size),
    };
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.side === "left") d.sizeAt(Math.max(140, Math.min(640, d.startSize + dx)));
    else if (d.side === "right") d.sizeAt(Math.max(140, Math.min(640, d.startSize - dx)));
    else d.sizeAt(Math.max(80, Math.min(600, d.startSize - dy)));
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Pointer already gone.
    }
  };

  const gridStyle: CSSProperties = {
    ...theme,
    ...({
      "--wb-left": `${sizes.left ?? leftWidth}px`,
      "--wb-right": `${sizes.right ?? rightWidth}px`,
      "--wb-bottom": `${sizes.bottom ?? bottomHeight}px`,
    } as CSSProperties),
    ...style,
  };

  const handle = (side: DragState["side"], kind: "left" | "right" | "bottom") => (
    <div
      key={kind}
      data-mey-workbench-handle={kind}
      className={`mey-workbench__handle mey-workbench__handle--${kind}`}
      role="separator"
      aria-orientation={kind === "bottom" ? "horizontal" : "vertical"}
      onPointerDown={onHandleDown(side)}
      onPointerMove={onHandleMove}
      onPointerUp={onHandleUp}
      onPointerCancel={onHandleUp}
    />
  );

  return (
    <div
      data-mey-workbench
      data-element={element}
      className={cn("mey-workbench", className)}
      style={gridStyle}
    >
      <div className="mey-workbench__main">
        {left && <MeyPane element={element} {...left} className={cn("mey-workbench__rail mey-workbench__rail--left", left.className)} />}
        {left && handle("left", "left")}
        <div className="mey-workbench__center">
          <MeyPane element={element} bare scroll={false} {...center} className={cn("mey-workbench__center", center?.className)} />
        </div>
        {right && handle("right", "right")}
        {right && <MeyPane element={element} {...right} className={cn("mey-workbench__rail mey-workbench__rail--right", right.className)} />}
      </div>
      {bottom && (
        <>
          {handle("bottom", "bottom")}
          <MeyPane element={element} {...bottom} className={cn("mey-workbench__bottom", bottom.className)} />
        </>
      )}
    </div>
  );
}
