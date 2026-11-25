"use client";

import type { CSSProperties } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./feedback.css";

export interface MeySkeletonProps {
  /** Element whose accent tints the shimmer. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Width (any CSS length). Default "100%". */
  width?: string | number;
  /** Height (any CSS length). Default "1em". */
  height?: string | number;
  /** Corner radius override. Defaults to the token radius. */
  radius?: string | number;
  /** Render as a circle (ignores `radius`). */
  circle?: boolean;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
  className?: string;
  /** Inline style — merged **after** `cssVars`. */
  style?: CSSProperties;
}

export interface MeySkeletonImplProps extends MeySkeletonProps {
  element: MeyElement;
}

/**
 * MeySkeleton — loading placeholder.
 *
 * NOTE: `MeySkeleton` means *loading UI*, never the app shell (that is
 * `MeyShell`). Do not reuse this name for layout.
 */
export function MeySkeleton(props: MeySkeletonProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeySkeleton");
  const Impl = resolveMeyComponent<MeySkeletonImplProps>(element, "MeySkeleton", MeySkeletonFallback);
  return <Impl {...props} element={element} />;
}

function MeySkeletonFallback({
  element,
  width = "100%",
  height = "1em",
  radius,
  circle,
  cssVars,
  className,
  style,
}: MeySkeletonImplProps) {
  const theme = useMeyElementTheme(element);
  const resolved: CSSProperties = {
    ...theme.vars,
    width,
    height,
    borderRadius: circle ? "var(--radius-full, 999px)" : radius ?? "var(--radius-sm, 6px)",
    ...cssVars,
    ...style,
  };

  return (
    <span
      aria-hidden
      data-mey-skeleton
      data-element={element}
      className={cn("mey-skeleton block", className)}
      style={resolved}
    />
  );
}

/** A stack of skeleton lines for text blocks. */
export interface MeySkeletonTextProps {
  element?: MeyElement;
  lines?: number;
  /** Last line width, as a percentage. */
  lastLineWidth?: string;
  cssVars?: CSSProperties;
  className?: string;
  style?: CSSProperties;
}

export function MeySkeletonText({
  element,
  lines = 3,
  lastLineWidth = "66%",
  cssVars,
  className,
  style,
}: MeySkeletonTextProps) {
  const resolved = resolveMeyElement(element, useMeyElement(), "MeySkeletonText");
  return (
    <span
      data-mey-skeleton-text
      data-element={resolved}
      className={cn("flex flex-col gap-2", className)}
      style={{ ...cssVars, ...style }}
    >
      {Array.from({ length: Math.max(1, lines) }, (_, i) => (
        <MeySkeleton
          key={i}
          element={resolved}
          height="0.85em"
          width={i === lines - 1 ? lastLineWidth : "100%"}
        />
      ))}
    </span>
  );
}
