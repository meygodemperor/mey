import type { CSSProperties } from "react";
import { MeyGoogleIcon } from "./MeyGoogleIcon";
import { MeyButton } from "./MeyButton";
import type { MeyElement } from "../elements";

export interface MeyGoogleButtonProps {
  /** Server route that starts Google sign-in (e.g. `/auth/google?next=…`). */
  href: string;
  /** Self-scope voicing, as on MeyButton. Optional: ambient scope applies. */
  element?: MeyElement;
  className?: string;
  style?: CSSProperties;
}

/**
 * Standard Google sign-in entry (kit-owned — apps must not hand-roll
 * it). Renders as the app's primary button in every treatment aspect
 * (shape, border, shadow, hover) with ONE difference: the fill is the
 * theme surface (white in light registers, the pack's dark surface
 * in dark registers) instead of the accent colour, so the Google
 * mark sits naturally. Label + official G icon are fixed.
 */
export function MeyGoogleButton({ href, element, className, style }: MeyGoogleButtonProps) {
  return (
    <MeyButton
      element={element}
      variant="default"
      href={href}
      className={className}
      style={{
        "--mey-button-bg": "var(--mey-surface)",
        "--mey-button-ink": "var(--mey-text)",
        ...style,
      } as CSSProperties}
    >
      <MeyGoogleIcon /> Continue with Google
    </MeyButton>
  );
}
