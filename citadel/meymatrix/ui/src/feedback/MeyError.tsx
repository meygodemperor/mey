"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyButton } from "../components/MeyButton";
import "./feedback.css";

/** The standard action envelope apps return from server actions / mutations. */
export interface MeyActionEnvelope<T = unknown> {
  ok: boolean;
  code?: string;
  message?: string;
  data?: T;
}

export interface MeyErrorProps {
  /** Element whose voice frames the failure. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Envelope, Error, or plain message. */
  error?: MeyActionEnvelope | Error | string | null;
  title?: string;
  /** Retry handler — renders a "Try again" button when provided. */
  onRetry?: () => void;
  /** Extra action(s). */
  action?: ReactNode;
  /** Fill a padded block. Default true. */
  block?: boolean;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
  className?: string;
  /** Inline style — merged **after** `cssVars`. */
  style?: CSSProperties;
}

export interface MeyErrorImplProps extends MeyErrorProps {
  element: MeyElement;
}

function resolve(error: MeyErrorProps["error"]): { title?: string; message?: string; code?: string } {
  if (!error) return {};
  if (typeof error === "string") return { message: error };
  if (error instanceof Error) return { message: error.message };
  return { message: error.message, code: error.code };
}

/**
 * MeyError — the standard failure state.
 *
 * Accepts the Mey action envelope (`{ ok, code, message }`), an `Error`, or a
 * plain string, so server actions and client boundaries render the same way.
 * Destructive semantics are deliberately fixed; the element only frames the
 * typography and surface.
 */
export function MeyError(props: MeyErrorProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyError");
  const Impl = resolveMeyComponent<MeyErrorImplProps>(element, "MeyError", MeyErrorFallback);
  return <Impl {...props} element={element} />;
}

function MeyErrorFallback({
  element,
  error,
  title,
  onRetry,
  action,
  block = true,
  cssVars,
  className,
  style,
}: MeyErrorImplProps) {
  const theme = useMeyElementTheme(element);
  const resolved = resolve(error);
  return (
    <div
      role="alert"
      data-mey-error
      data-element={element}
      className={cn(
        "mey-error flex flex-col items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 text-center",
        block && "px-6 py-10",
        className
      )}
      style={{ ...theme.vars, ...cssVars, ...style }}
    >
      <span
        className="text-sm font-semibold uppercase tracking-wider text-destructive"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        {title ?? "Something went wrong"}
      </span>
      {resolved.message && <p className="max-w-prose text-sm text-muted-foreground">{resolved.message}</p>}
      {resolved.code && <code className="text-xs text-muted-foreground/70">{resolved.code}</code>}
      {(onRetry || action) && (
        <div className="mt-1 flex items-center gap-2">
          {onRetry && (
            <MeyButton element={element} size="sm" variant="secondary" onClick={onRetry}>
              Try again
            </MeyButton>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
