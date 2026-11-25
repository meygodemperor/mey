"use client";

import { useId, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "../../cn";
import type { MeyBaseProps, MeySize } from "../../types";
import { useEscape, useFocusTrap, useScrollLock } from "../../hooks/overlay";
import { MeyOverlayPortal } from "./portal";
import { MeyIcon } from "../MeyIcon";

export interface MeyModalProps extends MeyBaseProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Footer slot (actions). */
  footer?: ReactNode;
  size?: MeySize;
  /** Close when the backdrop is clicked. Default true. */
  closeOnOverlay?: boolean;
  /** Close on Escape. Default true. */
  closeOnEscape?: boolean;
  /** Show the corner close button. Default true. */
  showClose?: boolean;
}

const WIDTH: Record<MeySize, string> = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" };

/**
 * MeyModal — the shared dialog primitive (Mey-owned a11y).
 *
 * Portal + focus trap + scroll lock + Escape stack + `aria-modal`. z-index from
 * the `--mey-z-modal` token. No headless dependency.
 */
export function MeyModal({
  brand,
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnOverlay = true,
  closeOnEscape = true,
  showClose = true,
  cssVars,
  className,
  style,
}: MeyModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const auto = useId();
  const titleId = `${auto}-title`;
  const descId = `${auto}-desc`;

  useScrollLock(open);
  useFocusTrap(ref, open);
  useEscape(open, () => {
    if (closeOnEscape) onClose();
  });

  if (!open) return null;

  return (
    <MeyOverlayPortal>
      <div
        data-mey-modal-backdrop
        className="fixed inset-0 flex items-center justify-center p-4"
        style={{ zIndex: "var(--mey-z-modal)" as unknown as number }}
        onMouseDown={closeOnOverlay ? (e) => e.target === e.currentTarget && onClose() : undefined}
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" aria-hidden />
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          data-mey-modal
          data-mey-brand={brand ?? undefined}
          className={cn(
            "mey-modal relative w-full rounded-lg border border-line bg-surface p-6 shadow-2xl",
            WIDTH[size],
            className
          )}
          style={{ ...cssVars, ...style } as CSSProperties}
        >
          {showClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3 top-3 rounded-md p-1 text-text-muted transition-colors hover:text-text"
            >
              <MeyIcon name="close" size={18} />
            </button>
          )}
          {title && (
            <h2 id={titleId} className="mb-1 pr-6 text-lg font-heading uppercase tracking-wider text-text">
              {title}
            </h2>
          )}
          {description && (
            <p id={descId} className="mb-4 text-sm text-text-muted">
              {description}
            </p>
          )}
          <div className={cn(title || description ? "mt-2" : "")}>{children}</div>
          {footer && <div className="mt-6 flex items-center justify-end gap-2">{footer}</div>}
        </div>
      </div>
    </MeyOverlayPortal>
  );
}
