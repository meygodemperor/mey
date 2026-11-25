import type { CSSProperties } from "react";

/**
 * The font variables next/font generates. The shell merges these after the
 * `way` theme, so the theme names its voices and the host supplies the faces.
 */
export const FONT_VARS = {
  "--font-heading": "var(--font-oswald)",
  "--font-body": "var(--font-space-grotesk)",
  "--font-logo": "var(--font-chakra-petch)",
  "--font-label": "var(--font-chakra-petch)",
  "--font-mono": "var(--font-chakra-petch)",
  "--mey-wordmark-logo": "var(--font-chakra-petch)",
  "--mey-wordmark-oswald": "var(--font-oswald)",
  "--mey-wordmark-twitch": "var(--font-space-grotesk)",
} as CSSProperties;
