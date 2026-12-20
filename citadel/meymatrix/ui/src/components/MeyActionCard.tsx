"use client";

import { useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { MeyCard } from "./MeyCard";
import "./mey-action-card.css";

export interface MeyActionCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect" | "title"> {
  /** Element brand — voices the underlying MeyCard frame. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Left slot — the framed eye node (callers pass their JournalCard-style framed MeyEye). Absent = no eye column. */
  eye?: ReactNode;
  /** Eyebrow line above the title (e.g. a formatted day). Absent = no kicker. */
  kicker?: ReactNode;
  /** One-line card title, truncated. */
  title: ReactNode;
  /** Right-hand action buttons. Clicks are shielded from the card's select handler. */
  actions?: ReactNode;
  /** Selected card: black border stays, hard shadow turns accent (orange on sun). */
  selected?: boolean;
  /** Select handler for the card body; makes the card keyboard-focusable. */
  onSelect?: () => void;
}

export interface MeyActionCardImplProps extends MeyActionCardProps {
  element: MeyElement;
}

/**
 * MeyActionCard — the one list-row card, based on MeyAvatar's JournalCard:
 * MeyCard frame, optional framed eye, optional kicker over the title,
 * action buttons riding the right. Cards that don't need the eye or the
 * kicker simply omit them — there are no layout variants. The border is
 * always ink; the resting hard shadow is ink, and selected shadow is accent.
 */
/* Minimum held-press time so fast taps complete the dip-and-return. */
const MIN_PRESS_MS = 180;

export function MeyActionCard(props: MeyActionCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyActionCard");
  const Impl = resolveMeyComponent<MeyActionCardImplProps>(element, "MeyActionCard", MeyActionCardImpl);
  return <Impl {...props} element={element} />;
}

function MeyActionCardImpl({
  element,
  eye,
  kicker,
  title,
  actions,
  selected,
  onSelect,
  className,
  style,
  onClick,
  onKeyDown,
  onKeyUp,
  onBlur,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onPointerMove,
  ...rest
}: MeyActionCardImplProps) {
  /* Keyboard press mirrors the mouse :active press (canonical pattern):
   * Enter/Space hold sets data-pressed until keyup/blur. */
  const [pressed, setPressed] = useState(false);
  /* Fast taps still finish the press cycle: release is held until the
   * press has been down at least MIN_PRESS_MS (dip + return ≈ 180ms),
   * so a quick click never freezes mid-dip and springs back. */
  const pressStart = useRef(0);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* Deferred select: on mobile the tap's action hides the card at once
   * (master-detail flips the list to display:none, journal/mandala push
   * a new route and unmount the list), so a synchronous onSelect cuts
   * the dip before it can paint. Holding the action until the minimum
   * press window elapses lets the animation complete first. */
  const selectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  /* Scroll intent: a press that moves past a small slop is a scroll/drag,
   * never a tap — cancel the press (dip releases at once) and suppress the
   * trailing click's select, instead of relying on the browser to cancel
   * the click after the pan (PWA WebViews don't always). */
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const dragCancelled = useRef(false);
  /* Touch/pen presses paint their dip only after a short beat: a scroll
   * gesture claims the pointer (move past slop, or pointercancel) within
   * that window, so scrolling across a card never flashes its press
   * animation. Mouse presses paint at once (no scroll-from-card). */
  const pressDelay = useRef<ReturnType<typeof setTimeout> | null>(null);
  function clearPressDelay() {
    if (pressDelay.current) {
      clearTimeout(pressDelay.current);
      pressDelay.current = null;
    }
  }
  function clearRelease() {
    if (releaseTimer.current) {
      clearTimeout(releaseTimer.current);
      releaseTimer.current = null;
    }
  }
  function clearSelect() {
    if (selectTimer.current) {
      clearTimeout(selectTimer.current);
      selectTimer.current = null;
    }
  }
  function pressDown() {
    pressStart.current = Date.now();
    clearRelease();
    setPressed(true);
  }
  function pressUp() {
    clearPressDelay();
    /* A pending select owns the release — it fires (and releases) once
     * the minimum press window elapses. */
    if (selectTimer.current) return;
    const wait = Math.max(0, MIN_PRESS_MS - (Date.now() - pressStart.current));
    if (wait > 0) {
      clearRelease();
      releaseTimer.current = setTimeout(() => setPressed(false), wait);
    } else {
      setPressed(false);
    }
  }
  /* Hold the select until the press has been down MIN_PRESS_MS so the
   * dip paints fully before the action hides/unmounts the card. A press
   * that never started (programmatic click) fires at once. */
  function commitSelect() {
    const fn = onSelectRef.current;
    if (!fn) return;
    clearRelease();
    clearSelect();
    const wait = Math.max(0, MIN_PRESS_MS - (Date.now() - pressStart.current));
    if (wait > 0) {
      selectTimer.current = setTimeout(() => {
        selectTimer.current = null;
        setPressed(false);
        fn();
      }, wait);
    } else {
      setPressed(false);
      fn();
    }
  }
  useEffect(
    () => () => {
      clearRelease();
      clearSelect();
      clearPressDelay();
    },
    [],
  );
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e);
    if (!onSelect || e.defaultPrevented || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pressDown();
      commitSelect();
    }
  }
  function handleKeyUp(e: KeyboardEvent<HTMLDivElement>) {
    onKeyUp?.(e);
    pressUp();
  }
  /* Touch/pen/mouse press mirrors the keyboard held state — :active
   * alone flashes too briefly (or not at all) on touch taps. */
  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    onPointerDown?.(e);
    if (e.button === 0 || e.pointerType === "touch" || e.pointerType === "pen") {
      pressStart.current = Date.now();
      clearRelease();
      clearPressDelay();
      pressOrigin.current = { x: e.clientX, y: e.clientY };
      dragCancelled.current = false;
      /* Mouse dips at once; touch/pen dip only once the gesture is known
       * to be a tap (still down, unmoved, after the beat). */
      if (e.pointerType === "mouse") {
        setPressed(true);
      } else {
        pressDelay.current = setTimeout(() => setPressed(true), 70);
      }
    }
  }
  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    onPointerMove?.(e);
    const origin = pressOrigin.current;
    if (!origin || dragCancelled.current) return;
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) <= 10) return;
    dragCancelled.current = true;
    pressOrigin.current = null;
    clearSelect();
    clearRelease();
    clearPressDelay();
    setPressed(false);
  }
  function handlePointerRelease(kind: "up" | "leave" | "cancel") {
    return (e: ReactPointerEvent<HTMLDivElement>) => {
      /* A scroll-taken pointer (cancel) or an already-cancelled drag
       * releases at once — no minimum-press dip hold while scrolling. */
      if (kind === "cancel") {
        dragCancelled.current = true;
        pressOrigin.current = null;
        clearSelect();
        clearRelease();
        clearPressDelay();
        setPressed(false);
      } else if (dragCancelled.current) {
        clearRelease();
        clearPressDelay();
        setPressed(false);
      } else {
        pressUp();
      }
      if (kind === "up") onPointerUp?.(e);
      else if (kind === "leave") onPointerLeave?.(e);
      else onPointerCancel?.(e);
    };
  }
  /* Click commits the select through the minimum-press hold so the dip
   * completes even when the action immediately hides this card. A
   * caller-supplied onClick (via ...rest) still runs at once. */
  function handleClick(e: ReactMouseEvent<HTMLDivElement>) {
    onClick?.(e);
    pressOrigin.current = null;
    /* The click trailing a scroll drag is not a tap. */
    if (dragCancelled.current) {
      dragCancelled.current = false;
      return;
    }
    if (!e.defaultPrevented) commitSelect();
  }

  return (
    <MeyCard
      element={element}
      style={style}
      interactive={!!onSelect}
      onClick={onSelect || onClick ? handleClick : undefined}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={(e) => {
        pressUp();
        onBlur?.(e);
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerRelease("up")}
      onPointerLeave={handlePointerRelease("leave")}
      onPointerCancel={handlePointerRelease("cancel")}
      data-pressed={pressed ? "true" : undefined}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect && rest.tabIndex === undefined ? 0 : rest.tabIndex}
      aria-current={selected ? true : undefined}
      className={["mey-action-card", className].filter(Boolean).join(" ")}
      data-mey-action-card
      data-element={element}
      data-selected={selected ? "true" : undefined}
      data-selectable={onSelect ? "true" : undefined}
      {...rest}
    >
      <div className="mey-action-card__row">
        {eye ? <span className="mey-action-card__eye">{eye}</span> : null}
        <span className="mey-action-card__text">
          {kicker ? <span className="mey-action-card__kicker">{kicker}</span> : null}
          <span className="mey-action-card__title">{title}</span>
        </span>
        {actions ? (
          <span className="mey-action-card__actions" onClick={(e) => e.stopPropagation()}>
            {actions}
          </span>
        ) : null}
      </div>
    </MeyCard>
  );
}
