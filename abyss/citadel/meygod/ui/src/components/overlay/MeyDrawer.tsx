"use client";

import { useId, useRef, type ReactNode } from "react";
import { cn } from "../../cn";
import type { MeyBaseProps, MeySize } from "../../types";
import { useEscape, useFocusTrap, useScrollLock } from "../../hooks/overlay";
import { MeyOverlayPortal } from "./portal";
import { MeyIcon } from "../MeyIcon";

export type MeyDrawerSide = "left" | "right" | "bottom";

export interface MeyDrawerProps extends MeyBaseProps {
  open: boolean;
  onClose: () => void;
  side?: MeyDrawerSide;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: MeySize;
  closeOnOverlay?: boolean;
  closeOnEscape?: boolean;
  showClose?: boolean;
}

const SIDE_PANEL: Record<MeyDrawerSide, string> = {
  left: "left-0 top-0 h-full w-full max-w-md",
  right: "right-0 top-0 h-full w-full max-w-md",
  bottom: "bottom-0 left-0 w-full max-h-[85vh] rounded-t-lg",
};

const SIZE_WIDTH: Record<MeySize, string> = { sm: "sm:max-w-sm", md: "sm:max-w-md", lg: "sm:max-w-xl" };

/**
 * MeyDrawer — a slide-over panel (Mey-owned a11y: portal, focus trap, scroll
 * lock, Escape). z-index from `--mey-z-drawer`.
 */
export function MeyDrawer({
  brand,
  open,
  onClose,
  side = "right",
  title,
  children,
  footer,
  size = "md",
  closeOnOverlay = true,
  closeOnEscape = true,
  showClose = true,
  cssVars,
  className,
  style,
}: MeyDrawerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const auto = useId();
  const titleId = `${auto}-title`;

  useScrollLock(open);
  useFocusTrap(ref, open);
  useEscape(open, () => {
    if (closeOnEscape) onClose();
  });

  if (!open) return null;

  return (
    <MeyOverlayPortal>
      <div
        data-mey-drawer-backdrop
        className="fixed inset-0"
        style={{ zIndex: "var(--mey-z-drawer)" as unknown as number }}
        onMouseDown={closeOnOverlay ? (e) => e.target === e.currentTarget && onClose() : undefined}
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" aria-hidden />
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          tabIndex={-1}
          data-mey-drawer
          data-mey-brand={brand ?? undefined}
          data-side={side}
          className={cn(
            "mey-drawer absolute flex flex-col border border-line bg-surface shadow-2xl",
            SIDE_PANEL[side],
            side !== "bottom" && SIZE_WIDTH[size],
            className
          )}
          style={{ ...cssVars, ...style }}
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            {title && (
              <h2 id={titleId} className="text-sm font-heading uppercase tracking-wider text-text">
                {title}
              </h2>
            )}
            {showClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-md p-1 text-text-muted transition-colors hover:text-text"
              >
                <MeyIcon name="close" size={18} />
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto p-5">{children}</div>
          {footer && <div className="border-t border-line px-5 py-3">{footer}</div>}
        </div>
      </div>
    </MeyOverlayPortal>
  );
}
