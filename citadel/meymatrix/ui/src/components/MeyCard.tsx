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
  children: ReactNode;
}

export interface MeyCardImplProps extends MeyCardProps {
  element: MeyElement;
}

/**
 * MeyCard — the element-aware card proxy.
 *
 * The fallback is a token-driven card frame (`rounded-lg border bg-card`)
 * that self-scopes the resolved element's theme, so it is tinted by element
 * even outside a shell. Root carries p-6 default padding so content reads
 * well out of the box (override with className). `interactive` adds the
 * hover affordance. Emits `mey-card--{element}` for per-element hooks.
 * An element may replace the whole implementation via `components.MeyCard`.
 */
export function MeyCard(props: MeyCardProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyCard");
  const Impl = resolveMeyComponent<MeyCardImplProps>(element, "MeyCard", MeyCardImpl);
  return <Impl {...props} element={element} />;
}

function MeyCardImpl({ element, interactive, className, style, children, ...rest }: MeyCardImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = [
    "mey-card",
    `mey-card--${element}`,
    "rounded-[var(--card-radius,0.5rem)] border bg-card text-card-foreground shadow-sm p-[var(--card-pad,1.5rem)]",
    interactive && "transition-colors hover:border-primary",
    className,
  ]
    .filter(Boolean)
    .join(" ");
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
      {...rest}
    >
      {children}
    </div>
  );
}
