import type { CSSProperties, ReactNode } from "react";
import type { MeyElement } from "../elements";
import type { MeyMode } from "../brand/types";
import { MeyWordmark } from "./MeyWordmark";
import type { MeyWordmarkFont } from "./vars";

/**
 * Canon brand → element for the brands whose lockup element is fixed by
 * the kit (not app-tunable). An explicit `element` prop wins for every
 * token; anything unlisted falls through to MeyWordmark's own ambient
 * resolution (MeyProvider), so app-specific brands stay correct.
 */
const CANON_ELEMENT: Partial<Record<string, MeyElement>> = {
  Agency: "earth",
  Avatar: "sun",
  Bit: "exchange",
  Buddy: "air",
  Cult: "fire",
  Empire: "sky",
  Foundry: "earth",
  Gateway: "way",
  God: "sun",
  Hero: "water",
  Power: "lightning",
  Vanguard: "abyss",
};

export interface MeyInlineWordmarkProps {
  /** Copy to scan for `Mey<Word>` brand tokens. Wins over `children`
   * when both are given; a non-string `children` renders as-is. */
  text?: string;
  /** String children are scanned like `text`; other nodes pass through. */
  children?: ReactNode;
  /** Element voiced for every token — forwarded to MeyWordmark. Without
   * it, canon brands use their fixed element and the rest resolve from
   * the ambient MeyProvider (MeyWordmark's standard contract). */
  element?: MeyElement;
  /** Force a mode for the prefix ink — passed through to MeyWordmark. */
  mode?: MeyMode;
  /** Font for each mark (part 2) — passed through to MeyWordmark. */
  font?: MeyWordmarkFont;
  /** Mark color — passed through to MeyWordmark (accent still wins). */
  color?: string;
  /** Chisel depth — passed through to MeyWordmark. */
  chisel?: number;
  className?: string;
  style?: CSSProperties;
}

const BRAND_TOKEN = /\bMey([A-Z][A-Za-z0-9]*)\b/g;

/**
 * MeyInlineWordmark — inline brand tokens in running copy.
 *
 * Scans `text` (or string `children`) for `Mey<Word>` tokens and renders
 * each as the two-tone <MeyWordmark> at text size; everything else stays
 * plain text. This replaces the per-app MarkedText splitters (one brand
 * hard-split per page) with one kit component an app binds once:
 *
 *   <MeyInlineWordmark text="Power to MeyVanguard, by MeyHero hands." />
 *
 * Server-safe: it calls no hooks itself — the client wordmark leaf
 * resolves its own ambient element/mode exactly as a direct
 * <MeyWordmark> would.
 */
export function MeyInlineWordmark({
  text,
  children,
  element,
  mode,
  font,
  color,
  chisel,
  className,
  style,
}: MeyInlineWordmarkProps) {
  const source = text ?? (typeof children === "string" ? children : undefined);
  if (source === undefined) return <>{children}</>;
  const parts = source.split(BRAND_TOKEN);
  if (parts.length === 1) return <>{source}</>;
  return (
    <span className={className} style={style}>
      {parts.map((part, i) => {
        // split() with a capture group interleaves plain text (even
        // indexes) and captured suffixes (odd indexes).
        if (i % 2 === 0) return part === "" ? null : <span key={i}>{part}</span>;
        const resolved = element ?? CANON_ELEMENT[part];
        return (
          <span key={i} style={{ fontSize: "1em" }}>
            <MeyWordmark
              element={resolved}
              name={part}
              mode={mode}
              font={font}
              color={color}
              chisel={chisel}
            />
          </span>
        );
      })}
    </span>
  );
}
