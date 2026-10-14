"use client";

import {
  cloneElement,
  isValidElement,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../../cn";
import type { MeyBaseProps } from "../../types";
import { useEscape, useFocusTrap, useOutsideClick } from "../../hooks/overlay";

export type MeyMenuAlign = "start" | "end";

export interface MeyMenuProps extends MeyBaseProps {
  /** The trigger element. Receives `aria-haspopup`/`aria-expanded`/onClick. */
  trigger: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>;
  children: ReactNode;
  align?: MeyMenuAlign;
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const ALIGN: Record<MeyMenuAlign, string> = {
  start: "left-0",
  end: "right-0",
};

/**
 * MeyMenu — an anchored popover menu (Mey-owned a11y: focus trap, outside
 * click, Escape). z-index from `--mey-z-popover`.
 */
export function MeyMenu({
  brand,
  trigger,
  children,
  align = "start",
  open,
  onOpenChange,
  cssVars,
  className,
  style,
}: MeyMenuProps) {
  const [internal, setInternal] = useState(false);
  const isOpen = open ?? internal;
  const setOpen = (next: boolean) => {
    if (open === undefined) setInternal(next);
    onOpenChange?.(next);
  };

  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, isOpen);
  useEscape(isOpen, () => setOpen(false));
  useOutsideClick(ref, isOpen, () => setOpen(false));

  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger, {
        "aria-haspopup": "menu",
        "aria-expanded": isOpen,
        onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
          trigger.props.onClick?.(e);
          setOpen(!isOpen);
        },
      } as ButtonHTMLAttributes<HTMLButtonElement>)
    : trigger;

  return (
    <div data-mey-menu-root className="relative inline-block">
      {triggerEl}
      {isOpen && (
        <div
          ref={ref}
          role="menu"
          tabIndex={-1}
          data-mey-menu
          data-mey-brand={brand ?? undefined}
          className={cn(
            "mey-menu absolute z-10 mt-1 min-w-44 rounded-md border border-line bg-surface p-1 shadow-xl",
            ALIGN[align],
            className
          )}
          style={{
            zIndex: "var(--mey-z-popover)" as unknown as number,
            ...cssVars,
            ...style,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export interface MeyMenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/** A single menu row. */
export function MeyMenuItem({ className, children, ...props }: MeyMenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      data-mey-menu-item
      className={cn(
        "mey-menu-item flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-text transition-colors hover:bg-accent/10 hover:text-accent disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
