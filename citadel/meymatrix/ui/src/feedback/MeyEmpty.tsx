"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./feedback.css";

export interface MeyEmptyProps {
  /** Element whose accent tints the empty state. Falls back to MeyProvider. */
  element?: MeyElement;
  title?: string;
  description?: ReactNode;
  /** Illustration / icon slot. */
  icon?: ReactNode;
  /** Primary action slot. */
  action?: ReactNode;
  /** Fill a padded block. Default true. */
  block?: boolean;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
  className?: string;
  /** Inline style — merged **after** `cssVars`. */
  style?: CSSProperties;
}

export interface MeyEmptyImplProps extends MeyEmptyProps {
  element: MeyElement;
}

/** MeyEmpty — the standard "no data yet" state. */
export function MeyEmpty(props: MeyEmptyProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyEmpty");
  const Impl = resolveMeyComponent<MeyEmptyImplProps>(element, "MeyEmpty", MeyEmptyFallback);
  return <Impl {...props} element={element} />;
}

function MeyEmptyFallback({
  element,
  title = "Nothing here yet",
  description,
  icon,
  action,
  block = true,
  cssVars,
  className,
  style,
}: MeyEmptyImplProps) {
  const theme = useMeyElementTheme(element);
  return (
    <div
      data-mey-empty
      data-element={element}
      className={cn(
        "mey-empty flex flex-col items-center gap-3 rounded-lg border border-dashed border-border text-center",
        block && "px-6 py-10",
        className
      )}
      style={{
        ...theme.vars,
        borderColor: "color-mix(in srgb, var(--color-accent) 28%, var(--border))",
        ...cssVars,
        ...style,
      }}
    >
      {icon && <span style={{ color: "var(--color-accent)" }}>{icon}</span>}
      <span
        className="text-sm font-semibold uppercase tracking-wider"
        style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent)" }}
      >
        {title}
      </span>
      {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
