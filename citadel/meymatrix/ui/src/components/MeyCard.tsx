"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./card.css";

export interface MeyCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — selects tokens/implementation. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Adds hover affordance for clickable cards. */
  interactive?: boolean;
  /** Animated conic-gradient flowing border (slots --mey-card-flow-a/-b). */
  flow?: boolean;
  children: ReactNode;
}

export interface MeyCardImplProps extends MeyCardProps {
  element: MeyElement;
}

/**
 * MeyCard — the element-aware card proxy.
 *
 * The fallback is a slotted card frame (card.css owns the look; no color
 * utilities in the markup) that self-scopes the resolved element's theme.
 * Root carries the --mey-card-pad default so content reads well out of the
 * box (override with className). `interactive` adds the hover affordance.
 * Emits `mey-card--{element}` for per-element hooks.
 * An element may replace the whole implementation via `components.MeyCard`.
 */
export function MeyCard(props: MeyCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyCard");
  const Impl = resolveMeyComponent<MeyCardImplProps>(element, "MeyCard", MeyCardImpl);
  return <Impl {...props} element={element} />;
}

function MeyCardImpl({ element, interactive, flow, className, style, children, ...rest }: MeyCardImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = ["mey-card", `mey-card--${element}`, className].filter(Boolean).join(" ");
  const merged: CSSProperties = {
    ...theme.vars,
    ...style,
  };

  return (
    <div
      className={classes}
      style={merged}
      data-mey-card
      data-element={element}
      data-interactive={interactive ? "true" : undefined}
      data-flow={flow ? "true" : undefined}
      {...rest}
    >
      {children}
    </div>
  );
}
