"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

/**
 * Trap focus inside `ref` while `active`, and restore focus to the previously
 * focused element on deactivate. Also prevents background scroll.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active || !ref.current) return;
    const root = ref.current;
    const previous = document.activeElement as HTMLElement | null;

    const first = focusables(root)[0] ?? root;
    first.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = focusables(root);
      if (items.length === 0) {
        e.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === firstEl || current === root)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && current === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      previous?.focus?.({ preventScroll: true });
    };
  }, [active, ref]);
}

let lockCount = 0;

/** Lock body scroll while `active`, ref-counted across nested overlays. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lockCount += 1;
    const { overflow, paddingRight } = document.body.style;
    if (lockCount === 1) {
      const gap = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    }
    return () => {
      lockCount -= 1;
      if (lockCount === 0) {
        document.body.style.overflow = overflow;
        document.body.style.paddingRight = paddingRight;
      }
    };
  }, [active]);
}

// Escape stack — only the topmost open overlay reacts to Escape.
const escStack: Array<(e: KeyboardEvent) => void> = [];
let escBound = false;

function bindEsc() {
  if (escBound || typeof document === "undefined") return;
  escBound = true;
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || escStack.length === 0) return;
    escStack[escStack.length - 1](e);
  });
}

/** Call `onEscape` when Escape is pressed and this overlay is topmost. */
export function useEscape(active: boolean, onEscape: (e: KeyboardEvent) => void) {
  const handler = useRef(onEscape);
  handler.current = onEscape;
  useEffect(() => {
    if (!active) return;
    bindEsc();
    const fn = (e: KeyboardEvent) => handler.current(e);
    escStack.push(fn);
    return () => {
      const i = escStack.indexOf(fn);
      if (i >= 0) escStack.splice(i, 1);
    };
  }, [active]);
}

/** Call `onOutside` when a pointer event lands outside `ref`. */
export function useOutsideClick(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onOutside: () => void
) {
  const handler = useRef(onOutside);
  handler.current = onOutside;
  useEffect(() => {
    if (!active) return;
    const fn = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) handler.current();
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, [active, ref]);
}
