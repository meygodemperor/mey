"use client";

import { useState, type HTMLAttributes, KeyboardEvent, ReactNode } from "react";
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
  onKeyDown,
  onKeyUp,
  onBlur,
  ...rest
}: MeyActionCardImplProps) {
  /* Keyboard press mirrors the mouse :active press (canonical pattern):
   * Enter/Space hold sets data-pressed until keyup/blur. */
  const [pressed, setPressed] = useState(false);
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e);
    if (!onSelect || e.defaultPrevented || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setPressed(true);
      onSelect();
    }
  }
  function handleKeyUp(e: KeyboardEvent<HTMLDivElement>) {
    onKeyUp?.(e);
    setPressed(false);
  }

  return (
    /* Wrapper owns the shadow so presses move only the card; the
     * card's own theme shadow is switched off inline (MeyCard's inline
     * theme vars would otherwise repaint it and move with the card). */
    <div
      className="mey-action-card-wrap"
      data-mey-action-card-wrap
      data-selected={selected ? "true" : undefined}
      data-selectable={onSelect ? "true" : undefined}
    >
      <MeyCard
        element={element}
        style={{ ...style, boxShadow: "none" }}
      interactive={!!onSelect}
      onClick={onSelect ? () => onSelect() : undefined}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={(e) => {
        setPressed(false);
        onBlur?.(e);
      }}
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
    </div>
  );
}
