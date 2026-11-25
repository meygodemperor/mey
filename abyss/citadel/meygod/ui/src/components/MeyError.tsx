import type { ReactNode } from "react";
import { cn } from "../cn";
import type { MeyBaseProps } from "../types";
import { MeyButton } from "./MeyButton";

/** The standard action envelope apps return from server actions / mutations. */
export interface MeyActionEnvelope<T = unknown> {
  ok: boolean;
  code?: string;
  message?: string;
  data?: T;
}

export interface MeyErrorProps extends MeyBaseProps {
  /** Envelope, Error, or plain message. */
  error?: MeyActionEnvelope | Error | string | null;
  title?: string;
  /** Retry handler — renders a "Try again" button when provided. */
  onRetry?: () => void;
  /** Extra action(s). */
  action?: ReactNode;
  /** Fill a padded block. Default true. */
  block?: boolean;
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
 */
export function MeyError({ brand, error, title, onRetry, action, block = true, cssVars, className, style }: MeyErrorProps) {
  const resolved = resolve(error);
  return (
    <div
      role="alert"
      data-mey-error
      data-mey-brand={brand ?? undefined}
      className={cn(
        "mey-error flex flex-col items-center gap-3 rounded-lg border border-danger/40 bg-danger/5 text-center",
        block && "px-6 py-10",
        className
      )}
      style={{ ...cssVars, ...style }}
    >
      <span className="text-sm font-heading uppercase tracking-wider text-danger">
        {title ?? "Something went wrong"}
      </span>
      {resolved.message && <p className="max-w-prose text-sm text-text-muted">{resolved.message}</p>}
      {resolved.code && <code className="text-xs text-text-muted/70">{resolved.code}</code>}
      {(onRetry || action) && (
        <div className="mt-1 flex items-center gap-2">
          {onRetry && (
            <MeyButton brand={brand} size="sm" tone="secondary" onClick={onRetry}>
              Try again
            </MeyButton>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
